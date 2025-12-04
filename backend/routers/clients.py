from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models import Client

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/")
def create_client(name: str, db: Session = Depends(get_db)):
    if db.query(Client).filter(Client.name == name).first():
        raise HTTPException(status_code=400, detail="Client name already exists")
    client = Client(name=name)
    db.add(client)
    db.commit()
    db.refresh(client)
    return {"id": client.id, "name": client.name}

@router.get("/")
def list_clients(db: Session = Depends(get_db)):
    clients = db.query(Client).all()
    return [{"id": c.id, "name": c.name} for c in clients]