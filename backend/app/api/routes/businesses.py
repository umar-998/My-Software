from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.business import Business, Membership
from app.models.user import User
from app.schemas.auth import BusinessCreate, BusinessResponse
router = APIRouter(prefix="/businesses", tags=["business workspaces"])
@router.post("", response_model=BusinessResponse, status_code=201)
def create_business(data: BusinessCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    business = Business(name=data.name.strip(), business_type=data.business_type, created_by=user.id)
    db.add(business)
    db.flush()
    membership = Membership(user_id=user.id, business_id=business.id, role="owner")
    db.add(membership)
    db.commit()
    db.refresh(business)
    return BusinessResponse(id=business.id, name=business.name, business_type=business.business_type, role=membership.role)
@router.get("", response_model=list[BusinessResponse])
def list_businesses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(Business, Membership.role).join(Membership, Membership.business_id == Business.id).where(Membership.user_id == user.id)).all()
    return [BusinessResponse(id=b.id, name=b.name, business_type=b.business_type, role=role) for b, role in rows]
