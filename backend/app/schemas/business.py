from pydantic import BaseModel, ConfigDict, Field

class BusinessCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    business_type: str = Field(default="general", min_length=2, max_length=40)

class BusinessResponse(BaseModel):
    id: int
    name: str
    business_type: str
    role: str
    model_config = ConfigDict(from_attributes=True)
