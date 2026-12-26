import os
import math
import random
from PIL import Image, ImageDraw, ImageFont

# Set output directly to Next.js frontend/public/products/images directory
base_dir = os.path.dirname(os.path.abspath(__file__))
out_dir = os.path.abspath(os.path.join(base_dir, "..", "frontend", "public", "products"))
img_dir = os.path.join(out_dir, "images")
os.makedirs(img_dir, exist_ok=True)

random.seed(42)

categories = {
    "Cleanser": [
        ("Gentle Gel Cleanser", "Amino acids + glycerin", "100 ml", 349, "Normal, Combination, Sensitive", "Daily cleansing; dryness"),
        ("Oil Control Foam Cleanser", "Niacinamide + zinc PCA", "100 ml", 399, "Oily, Combination", "Oiliness; visible pores"),
        ("Barrier Comfort Cleanser", "Ceramides + panthenol", "120 ml", 449, "Dry, Sensitive", "Dryness; barrier support"),
        ("Brightening Cleanser", "Vitamin C derivative + licorice", "100 ml", 429, "Normal, Combination", "Dullness; uneven tone"),
        ("Salicylic Clarifying Cleanser", "Salicylic acid + green tea", "100 ml", 449, "Oily, Acne-prone", "Acne-like appearance; oiliness"),
    ],
    "Moisturizer": [
        ("Hydra Barrier Cream", "Ceramides + hyaluronic acid", "50 g", 499, "Dry, Normal, Sensitive", "Dryness; hydration"),
        ("Oil-Free Water Gel", "Hyaluronic acid + panthenol", "50 g", 449, "Oily, Combination", "Oiliness; dehydration"),
        ("Calm Repair Cream", "Centella + ceramides", "50 g", 549, "Sensitive, Dry", "Redness appearance; dryness"),
        ("Daily Light Lotion", "Glycerin + squalane", "60 ml", 399, "Normal, Combination", "Daily hydration"),
        ("Night Recovery Cream", "Peptides + ceramides", "50 g", 649, "Normal, Dry", "Texture; dryness"),
    ],
    "Serum": [
        ("Niacinamide 10% Serum", "10% niacinamide + zinc PCA", "30 ml", 549, "Oily, Combination", "Oiliness; uneven tone"),
        ("Hyaluronic Hydration Serum", "Multi-weight hyaluronic acid", "30 ml", 599, "All skin types", "Dryness; dehydration"),
        ("Vitamin C Glow Serum", "10% vitamin C derivative + vitamin E", "30 ml", 649, "Normal, Combination", "Dullness; uneven tone"),
        ("Azelaic Balance Serum", "10% azelaic acid derivative", "30 ml", 699, "Combination, Sensitive", "Redness appearance; uneven tone"),
        ("Peptide Firming Serum", "Peptides + amino acids", "30 ml", 749, "Normal, Dry", "Texture; visible fine lines"),
    ],
    "Sunscreen": [
        ("Daily Shield SPF 50", "SPF 50 PA++++ broad-spectrum", "50 g", 599, "All skin types", "Sun protection"),
        ("Matte Shield SPF 50", "SPF 50 PA++++; lightweight gel", "50 g", 649, "Oily, Combination", "Sun protection; shine"),
        ("Hydra Shield SPF 50", "SPF 50 PA++++ + hyaluronic acid", "50 g", 649, "Dry, Normal", "Sun protection; dryness"),
        ("Sensitive Mineral Shield", "Mineral UV filters; SPF 50", "50 g", 699, "Sensitive, Dry", "Sun protection; sensitivity"),
        ("Tinted Daily Shield", "SPF 50 PA++++; light tint", "40 g", 699, "All skin types", "Sun protection; uneven tone"),
    ],
    "Treatment": [
        ("BHA Spot Serum", "2% salicylic acid", "15 ml", 499, "Oily, Acne-prone", "Blemish appearance; oiliness"),
        ("Barrier Repair Concentrate", "Ceramides + cholesterol + fatty acids", "30 ml", 749, "Dry, Sensitive", "Dryness; barrier support"),
        ("Tranexamic Tone Serum", "3% tranexamic acid + niacinamide", "30 ml", 699, "All skin types", "Pigmentation appearance; uneven tone"),
        ("PHA Gentle Resurfacing Serum", "5% PHA + panthenol", "30 ml", 649, "Normal, Sensitive", "Texture; dullness"),
        ("Caffeine Eye Serum", "Caffeine + peptides", "15 ml", 599, "All skin types", "Under-eye appearance"),
    ],
}

brands = ["Lumi Q Essentials", "Lumi Q Pro", "Lumi Q Daily", "Lumi Q SkinLab", "Lumi Q Pure"]
products = []

base = []
for cat, items in categories.items():
    for item in items:
        base.append((cat, *item))

for i in range(100):
    cat, name, spec, size, base_price, skin_types, concerns = base[i % len(base)]
    brand = brands[i % len(brands)]
    variant = ["Core", "Plus", "Advanced", "Calm", "Pro"][i // len(base)]
    price = base_price + ((i % 5) * 50) + (50 if variant in ["Advanced", "Pro"] else 0)
    product_name = f"{brand} {name}" if variant == "Core" else f"{brand} {name} {variant}"
    pid_str = f"lq-{(i+1):03d}"
    image_name = f"{pid_str}_product.png"
    
    products.append({
        "product_name": product_name,
        "category": cat,
        "size": size,
        "price_inr": price,
        "image_filename": image_name
    })

try:
    font_bold = ImageFont.truetype("arial.ttf", 34)
    font_small = ImageFont.truetype("arial.ttf", 22)
except:
    font_bold = font_small = None

for row in products:
    W, H = 700, 900
    img = Image.new("RGB", (W, H), (247, 246, 242))
    d = ImageDraw.Draw(img)

    d.rounded_rectangle((55, 55, W-55, H-55), radius=35, outline=(215, 213, 207), width=3)

    cx = W // 2
    bottle_w, bottle_h = 260, 430
    bx1, by1 = cx-bottle_w//2, 250
    bx2, by2 = cx+bottle_w//2, by1+bottle_h
    d.rounded_rectangle((bx1, by1, bx2, by2), radius=35, fill=(235, 235, 231), outline=(190, 190, 185), width=3)
    d.rounded_rectangle((cx-75, 195, cx+75, 260), radius=12, fill=(65, 65, 62))
    d.rectangle((cx-50, 160, cx+50, 205), fill=(85, 85, 82))

    d.rounded_rectangle((bx1+25, by1+90, bx2-25, by1+290), radius=18, fill=(252, 251, 247), outline=(205, 203, 197), width=2)
    d.text((cx, by1+120), "LUMI Q", font=font_bold, anchor="mm", fill=(40, 40, 38))
    short_name = row["product_name"].replace("Lumi Q ", "").replace("Lumi Q", "")
    if len(short_name) > 25:
        short_name = short_name[:22] + "..."
    d.text((cx, by1+175), short_name, font=font_small, anchor="mm", fill=(75, 75, 72))
    d.text((cx, by1+220), row["size"], font=font_small, anchor="mm", fill=(90, 90, 86))

    d.text((W//2, 760), row["category"], font=font_small, anchor="mm", fill=(75, 75, 72))
    d.text((W//2, 805), f"₹{row['price_inr']}", font=font_small, anchor="mm", fill=(45, 45, 43))

    img.save(os.path.join(img_dir, row["image_filename"]))

print(f"Success! Generated 100 packshot images directly in: {img_dir}")