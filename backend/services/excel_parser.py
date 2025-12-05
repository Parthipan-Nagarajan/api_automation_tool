# backend/services/excel_parser.py
import openpyxl
from typing import List, Dict, Any
import json

def parse_excel_file(file_path: str, sheet_name: str = None) -> tuple[List[Dict[str, Any]], str]:
    """
    Parse Excel file and extract data.
    Returns: (list of row dicts, actual sheet name used)
    """
    workbook = openpyxl.load_workbook(file_path, data_only=True)
    
    # Use provided sheet or first sheet
    if sheet_name and sheet_name in workbook.sheetnames:
        ws = workbook[sheet_name]
    else:
        ws = workbook.active
        sheet_name = ws.title
    
    # Extract headers from first row
    headers = []
    for cell in ws[1]:
        headers.append(cell.value if cell.value else f"column_{len(headers)}")
    
    # Extract data rows
    rows = []
    for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        row_data = {}
        for col_idx, header in enumerate(headers):
            row_data[header] = row[col_idx] if col_idx < len(row) else None
        rows.append(row_data)
    
    workbook.close()
    return rows, sheet_name

def validate_excel_headers(headers: List[str], required_fields: List[str]) -> bool:
    """Check if Excel has required columns for mapping."""
    return all(field in headers for field in required_fields)