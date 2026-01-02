from backend.database import Base, engine
from backend.models import Client, Project, Environment, Endpoint, Workflow, ExecutionLog, DataSet, DataSetRow, Defect

# Drop all tables
Base.metadata.drop_all(bind=engine)

# Recreate all tables
Base.metadata.create_all(bind=engine)

print("✓ Database reset complete")