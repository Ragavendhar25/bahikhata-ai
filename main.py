from urllib.parse import quote
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import engine, Base, get_db
from models import Customer, LedgerEntry, Shop
from auth import hash_password, check_password, make_token, get_current_shop
from ai_parser import parse_entry, transcribe
from corrector import correct_item
from fastapi.middleware.cors import CORSMiddleware

Base.metadata.create_all(bind=engine)
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- helpers ----------
def my_customer(customer_id: int, db: Session, shop: Shop) -> Customer:
    """Find a customer ONLY if it belongs to the logged-in shop."""
    c = db.query(Customer).filter(Customer.id == customer_id,
                                  Customer.shop_id == shop.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    return c

def totals(db: Session, customer_id: int):
    entries = db.query(LedgerEntry).filter(LedgerEntry.customer_id == customer_id).all()
    bought = sum(e.total for e in entries if e.entry_type == "purchase")
    paid = sum(e.total for e in entries if e.entry_type == "payment")
    return entries, bought, paid

def save_purchase(db: Session, customer_id: int, item: str, qty: float, price: float):
    e = LedgerEntry(customer_id=customer_id, entry_type="purchase", item=item,
                    quantity=qty, price=price, total=qty * price)
    db.add(e)
    db.commit()
    return e

# ---------- request shapes ----------
class RegisterIn(BaseModel):
    shop_name: str
    username: str
    password: str

class CustomerIn(BaseModel):
    name: str
    phone: str

class PurchaseIn(BaseModel):
    customer_id: int
    item: str
    quantity: float
    price: float

class PaymentIn(BaseModel):
    customer_id: int
    amount: float

class TextIn(BaseModel):
    customer_id: int
    text: str

# ---------- public routes ----------
@app.get("/")
def home():
    return {"message": "BahiKhata.AI is running"}

@app.get("/recorder")
def recorder():
    return FileResponse("recorder.html")

@app.post("/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if db.query(Shop).filter(Shop.username == data.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")
    db.add(Shop(shop_name=data.shop_name, username=data.username,
                password_hash=hash_password(data.password)))
    db.commit()
    return {"message": "Shop registered"}

@app.post("/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    s = db.query(Shop).filter(Shop.username == form.username).first()
    if not s or not check_password(form.password, s.password_hash):
        raise HTTPException(status_code=401, detail="Wrong username or password")
    return {"access_token": make_token(s.id), "token_type": "bearer"}

# ---------- protected routes (need a login ticket) ----------
@app.get("/me")
def me(shop: Shop = Depends(get_current_shop)):
    return {"shop_name": shop.shop_name, "username": shop.username}

@app.post("/customers")
def add_customer(data: CustomerIn, db: Session = Depends(get_db),
                 shop: Shop = Depends(get_current_shop)):
    if db.query(Customer).filter(Customer.shop_id == shop.id,
                                 Customer.phone == data.phone).first():
        raise HTTPException(status_code=400, detail="Phone already exists in your shop")
    c = Customer(shop_id=shop.id, name=data.name, phone=data.phone)
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "name": c.name, "phone": c.phone}

@app.get("/customers")
def list_customers(db: Session = Depends(get_db), shop: Shop = Depends(get_current_shop)):
    rows = db.query(Customer).filter(Customer.shop_id == shop.id).all()
    return [{"id": c.id, "name": c.name, "phone": c.phone} for c in rows]

@app.post("/purchase")
def add_purchase(data: PurchaseIn, db: Session = Depends(get_db),
                 shop: Shop = Depends(get_current_shop)):
    my_customer(data.customer_id, db, shop)
    e = save_purchase(db, data.customer_id, data.item, data.quantity, data.price)
    return {"message": "saved", "total": e.total}

@app.post("/payment")
def add_payment(data: PaymentIn, db: Session = Depends(get_db),
                shop: Shop = Depends(get_current_shop)):
    my_customer(data.customer_id, db, shop)
    db.add(LedgerEntry(customer_id=data.customer_id, entry_type="payment", total=data.amount))
    db.commit()
    return {"message": "payment saved"}

@app.get("/customers/{customer_id}/balance")
def balance(customer_id: int, db: Session = Depends(get_db),
            shop: Shop = Depends(get_current_shop)):
    my_customer(customer_id, db, shop)
    _, bought, paid = totals(db, customer_id)
    due = bought - paid
    return {"bought": bought, "paid": paid, "balance_due": due,
            "status": "advance" if due < 0 else "due" if due > 0 else "settled"}

@app.get("/customers/{customer_id}/ledger")
def ledger(customer_id: int, db: Session = Depends(get_db),
           shop: Shop = Depends(get_current_shop)):
    my_customer(customer_id, db, shop)
    rows = (db.query(LedgerEntry).filter(LedgerEntry.customer_id == customer_id)
              .order_by(LedgerEntry.created_at.desc()).all())
    return [{"id": e.id, "entry_type": e.entry_type, "item": e.item,
             "quantity": e.quantity, "price": e.price, "total": e.total,
             "created_at": e.created_at.isoformat()} for e in rows]

@app.post("/ai-entry")
def ai_entry(data: TextIn, db: Session = Depends(get_db),
             shop: Shop = Depends(get_current_shop)):
    my_customer(data.customer_id, db, shop)
    p = parse_entry(data.text)
    p["item"] = correct_item(p["item"], db, shop.id)
    e = save_purchase(db, data.customer_id, p["item"], p["quantity"], p["price"])
    return {"parsed": p, "total": e.total}

@app.post("/voice-entry")
async def voice_entry(customer_id: int = Form(...), language: str = Form(None),
                      audio: UploadFile = File(...), db: Session = Depends(get_db),
                      shop: Shop = Depends(get_current_shop)):
    my_customer(customer_id, db, shop)
    audio_bytes = await audio.read()
    text = transcribe(audio.filename, audio_bytes, language or None)
    p = parse_entry(text)
    p["item"] = correct_item(p["item"], db, shop.id)
    e = save_purchase(db, customer_id, p["item"], p["quantity"], p["price"])
    return {"heard": text, "parsed": p, "total": e.total}

@app.get("/customers/{customer_id}/bill")
def bill(customer_id: int, db: Session = Depends(get_db),
         shop: Shop = Depends(get_current_shop)):
    c = my_customer(customer_id, db, shop)
    entries, bought, paid = totals(db, customer_id)
    recent = [e for e in entries if e.entry_type == "purchase"][-5:]
    lines = [f"- {e.item} {e.quantity:g} x {e.price:g} = {e.total:g}" for e in recent]
    message = (f"Hello {c.name},\nYour recent items:\n" + "\n".join(lines) +
               f"\nTotal bought: {bought:g}\nPaid: {paid:g}\nBalance due: {bought - paid:g}"
               f"\nThank you!\n- {shop.shop_name}")
    phone = "".join(ch for ch in (c.phone or "") if ch.isdigit())
    return {"message": message, "whatsapp_link": f"https://wa.me/91{phone}?text={quote(message)}"}