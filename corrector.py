from rapidfuzz import process, fuzz
from models import LedgerEntry, Customer

def correct_item(item, db, shop_id):
    rows = (db.query(LedgerEntry.item)
              .join(Customer, Customer.id == LedgerEntry.customer_id)
              .filter(Customer.shop_id == shop_id)
              .distinct().all())
    known = [r[0] for r in rows if r[0]]
    if not known:
        return item
    match = process.extractOne(item.lower(), [k.lower() for k in known],
                               scorer=fuzz.WRatio, score_cutoff=80)
    return known[match[2]] if match else item