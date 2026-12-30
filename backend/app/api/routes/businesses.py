from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.business import Business, Membership
from app.models.user import User
from app.schemas.business import BusinessCreate, BusinessResponse

router = APIRouter(prefix="/businesses", tags=["businesses"])

@router.post("", response_model=BusinessResponse, status_code=201)
def create_business(payload: BusinessCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    business = Business(name=payload.name.strip(), business_type=payload.business_type.strip().lower())
    db.add(business)
    db.flush()
    membership = Membership(user_id=current_user.id, business_id=business.id, role="owner")
    db.add(membership)
    db.commit()
    db.refresh(business)
    return BusinessResponse(id=business.id, name=business.name, business_type=business.business_type, role=membership.role)

@router.get("", response_model=list[BusinessResponse])
def list_businesses(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rows = db.query(Business, Membership.role).join(Membership, Membership.business_id == Business.id).filter(Membership.user_id == current_user.id).all()
    return [BusinessResponse(id=b.id, name=b.name, business_type=b.business_type, role=role) for b, role in rows]
