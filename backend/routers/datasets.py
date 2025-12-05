# backend/routers/datasets.py
import os
import json
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import DataSet, DataSetRow, Project
from backend.services.excel_parser import parse_excel_file
from backend.schemas import ExecutionLogResponse
from typing import List, Optional
from datetime import datetime

router = APIRouter()

UPLOAD_DIR = "uploads/datasets"

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/datasets/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    project_id: int = Query(...),
    sheet_name: str = Query(None),
    db: Session = Depends(get_db)
):
    """Upload and parse an Excel file as a dataset."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Ensure upload directory exists
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    
    # Save file
    file_path = os.path.join(UPLOAD_DIR, f"{project_id}_{file.filename}")
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    try:
        # Parse Excel
        rows_data, used_sheet = parse_excel_file(file_path, sheet_name)
        
        # Create DataSet record
        dataset = DataSet(
            project_id=project_id,
            name=file.filename.replace(".xlsx", "").replace(".xls", ""),
            file_path=file_path,
            sheet_name=used_sheet,
            row_count=len(rows_data)
        )
        db.add(dataset)
        db.flush()
        
        # Create DataSetRow records
        for row_num, row_data in enumerate(rows_data, start=2):
            dset_row = DataSetRow(
                dataset_id=dataset.id,
                row_number=row_num,
                data=json.dumps(row_data)
            )
            db.add(dset_row)
        
        db.commit()
        db.refresh(dataset)
        
        return {
            "id": dataset.id,
            "name": dataset.name,
            "sheet_name": used_sheet,
            "row_count": len(rows_data),
            "sample_rows": rows_data[:3]  # Show first 3 rows as preview
        }
    
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to parse Excel: {str(e)}")

@router.get("/datasets")
def list_datasets(project_id: int = Query(...), db: Session = Depends(get_db)):
    """List all datasets for a project."""
    datasets = db.query(DataSet).filter(DataSet.project_id == project_id).all()
    return [
        {
            "id": ds.id,
            "name": ds.name,
            "sheet_name": ds.sheet_name,
            "row_count": ds.row_count,
            "created_at": ds.created_at
        }
        for ds in datasets
    ]

@router.get("/datasets/{dataset_id}")
def get_dataset(dataset_id: int, db: Session = Depends(get_db)):
    """Get dataset details with all rows."""
    dataset = db.query(DataSet).filter(DataSet.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    rows = db.query(DataSetRow).filter(DataSetRow.dataset_id == dataset_id).all()
    
    return {
        "id": dataset.id,
        "name": dataset.name,
        "sheet_name": dataset.sheet_name,
        "row_count": dataset.row_count,
        "rows": [
            {
                "id": r.id,
                "row_number": r.row_number,
                "data": json.loads(r.data),
                "status": r.status,
                "error_message": r.error_message
            }
            for r in rows
        ]
    }

@router.get("/datasets/{dataset_id}/stats")
def get_dataset_stats(dataset_id: int, db: Session = Depends(get_db)):
    """Get execution stats for a dataset."""
    rows = db.query(DataSetRow).filter(DataSetRow.dataset_id == dataset_id).all()
    
    pending = len([r for r in rows if r.status == "pending"])
    executed = len([r for r in rows if r.status == "executed"])
    failed = len([r for r in rows if r.status == "failed"])
    
    return {
        "total_rows": len(rows),
        "pending": pending,
        "executed": executed,
        "failed": failed,
        "success_rate": (executed / len(rows) * 100) if rows else 0
    }

@router.delete("/datasets/{dataset_id}")
def delete_dataset(dataset_id: int, db: Session = Depends(get_db)):
    """Delete a dataset and all its rows."""
    dataset = db.query(DataSet).filter(DataSet.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    # Delete file
    if os.path.exists(dataset.file_path):
        os.remove(dataset.file_path)
    
    db.delete(dataset)
    db.commit()
    
    return {"message": "Dataset deleted"}