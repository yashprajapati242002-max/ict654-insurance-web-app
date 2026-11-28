"""Generate er-diagram.svg from the Mongoose models (server/src/models).
Run: python3 docs/design/src/er_diagram.py  (then render.js turns it into PNG)."""
import os
W, H = 1500, 1130
BW = 300
ENT = {
 # name: (x, y, collection, [(field, type, key)], colour)
 'Family':   (40, 110, 'families', [('_id', 'ObjectId', 'PK'), ('code', 'String, unique, upper', 'UK'), ('name', 'String', ''), ('notes', 'String', ''), ('createdAt / updatedAt', 'Date', '')]),
 'Customer': (420, 110, 'customers', [('_id', 'ObjectId', 'PK'), ('family', '→ Family', 'FK'), ('title', 'String', ''), ('fullName', 'String, required', ''), ('nameKey', 'String (matching)', 'IX'), ('isBusiness', 'Boolean', ''), ('phones[]', 'raw, e164, display, type, valid, note', 'EMB'), ('email', 'String, lower', ''), ('referrerCode · agency', 'String', ''), ('notes · flags[]', 'String', ''), ('mergedInto', '→ Customer', 'FK'), ('active', 'Boolean', '')]),
 'Consent':  (800, 110, 'consents', [('_id', 'ObjectId', 'PK'), ('customer', '→ Customer, required', 'FK'), ('channel', 'phone | sms | email', ''), ('status', 'granted | withdrawn', ''), ('source · note', 'String', ''), ('recordedBy', '→ User', 'FK'), ('at', 'Date', 'IX')]),
 'Lead':     (1160, 110, 'leads', [('_id', 'ObjectId', 'PK'), ('customer', '→ Customer, required', 'FK'), ('family', '→ Family', 'FK'), ('rule', 'RENEWAL_DUE | CROSS_SELL_GAP | LAPSED | FAMILY_UPSELL', 'UK'), ('ruleKey', 'String (unique with rule)', 'UK'), ('title · reasons[]', 'String', ''), ('suggestedLine', 'String', ''), ('score', 'Number 0–100', 'IX'), ('scoreBreakdown[]', 'factor, points, reason', 'EMB'), ('requiresConsent', 'Boolean', ''), ('status', 'new | assigned | contacted | won | lost | closed', ''), ('assignedTo', '→ User', 'FK'), ('outcome', 'result, note, at, by → User', 'EMB'), ('activity[]', 'at, byName, action, note', 'EMB')]),
 'Insurer':  (40, 560, 'insurers', [('_id', 'ObjectId', 'PK'), ('name', 'String, unique (brand)', 'UK'), ('legalName', 'String', ''), ('lines[]', 'HEALTH | MOTOR | LIFE_PA | SME | HOME', ''), ('aliases[]', 'register spellings, upper', ''), ('website · contactPhone', 'String', ''), ('active', 'Boolean', '')]),
 'Policy':   (420, 560, 'policies', [('_id', 'ObjectId', 'PK'), ('customer', '→ Customer, required', 'FK'), ('family', '→ Family', 'FK'), ('product', '→ Product', 'FK'), ('productRaw · line · tier', 'String', ''), ('insurer', '→ Insurer', 'FK'), ('insurerRaw', 'String (as in register)', ''), ('insurerMatch', 'exact | fuzzy | unmapped | blank | manual', ''), ('vehicle', 'String, upper', ''), ('premium', 'Number (AUD / year)', ''), ('lastRenewalMonth', 'Date', ''), ('status', 'active | lapsed | cancelled | superseded', 'IX'), ('remarks[] · flags[]', 'String', ''), ('importKey', 'String, unique sparse', 'UK'), ('source', 'batch → ImportBatch, sheet, row', 'FK')]),
 'Renewal':  (800, 560, 'renewals', [('_id', 'ObjectId', 'PK'), ('policy', '→ Policy, required', 'FK'), ('customer', '→ Customer, required', 'FK'), ('family', '→ Family', 'FK'), ('dueDate', 'Date, required', 'IX'), ('status', 'upcoming | contacted | quoted | renewed | lapsed', 'IX'), ('assignedTo', '→ User', 'FK'), ('assignedToName/Date', 'register name, Date', ''), ('premium · previousPremium', 'Number (AUD)', ''), ('remindersDone[]', 'Number: 30, 14, 7', ''), ('history[]', 'at, by → User, action, from, to, note', 'EMB'), ('flags[]', 'String', '')]),
 'User':     (1160, 640, 'users', [('_id', 'ObjectId', 'PK'), ('name', 'String, required', ''), ('email', 'String, unique, lower', 'UK'), ('passwordHash', 'bcrypt, select: false', ''), ('role', 'admin | staff', ''), ('active', 'Boolean', ''), ('registerAliases[]', 'GIVEN TO names', ''), ('failedLogins · lockUntil', 'lockout, select: false', ''), ('lastLoginAt', 'Date', '')]),
 'Product':  (40, 870, 'products', [('_id', 'ObjectId', 'PK'), ('code', 'String, unique, upper', 'UK'), ('name', 'String, required', ''), ('line', 'HEALTH | MOTOR | LIFE_PA | SME | HOME', ''), ('aliases[]', 'cleaned register labels', ''), ('active', 'Boolean', '')]),
 'ImportBatch': (420, 940, 'importbatches', [('_id', 'ObjectId', 'PK'), ('fileName', 'String', ''), ('uploadedBy', '→ User', 'FK'), ('summary', 'Mixed (counts)', ''), ('issues[]', 'sheet, row, field, message, level', 'EMB')]),
 'AuditLog': (800, 950, 'auditlogs', [('_id', 'ObjectId', 'PK'), ('at', 'Date', 'IX'), ('user', '→ User', 'FK'), ('userName · action', 'String', ''), ('entity · entityId', 'String (any collection)', 'IX'), ('summary · ip', 'String', '')]),
}
ROW, HEAD = 19, 34
def box(name):
    x, y, coll, fields = ENT[name]
    return x, y, BW, HEAD + ROW * len(fields) + 8
COL = {'PK': '#b45309', 'FK': '#0f766e', 'UK': '#7c3aed', 'IX': '#64748b', 'EMB': '#2563eb'}
out = []
o = out.append
o(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Inter, Segoe UI, Arial, sans-serif">')
o('<rect width="100%" height="100%" fill="#fff"/>')
o('<text x="40" y="44" font-size="24" font-weight="700" fill="#134e4a">PolicyNest database schema (ER diagram)</text>')
o('<text x="40" y="68" font-size="13" fill="#334155">MongoDB, 11 collections, generated from server/src/models. Arrows point from the referencing field to the referenced collection; labels give cardinality. Gantt 2.3</text>')
# relationships: (from, to, label at from-end, label at to-end, path points)
def edge(pts, a, b, dash=False):
    d = 'M' + ' L'.join(f'{px},{py}' for px, py in pts)
    o(f'<path d="{d}" fill="none" stroke="#475569" stroke-width="1.5" {"stroke-dasharray=\"5 4\"" if dash else ""} marker-end="url(#ar)"/>')
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    o(f'<text x="{x1+5}" y="{y1-5}" font-size="12" font-weight="700" fill="#0f172a">{a}</text>')
    o(f'<text x="{x2+5}" y="{y2-6}" font-size="12" font-weight="700" fill="#0f172a">{b}</text>')
o('<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#475569"/></marker></defs>')
fx, fy, fw, fh = box('Family'); cx, cy, cw, ch = box('Customer')
edge([(cx, cy + 60), (fx + fw, cy + 60)], 'N', '1')                       # customer -> family
x, y, w, h = box('Consent'); edge([(x, y + 60), (cx + cw, y + 60)], 'N', '1')  # consent -> customer
lx, ly, lw, lh = box('Lead')
edge([(lx + 40, ly), (lx + 40, 92), (cx + cw - 40, 92), (cx + cw - 40, cy)], 'N', '1')  # lead -> customer
px, py, pw, ph = box('Policy')
edge([(px + 150, py), (cx + 150, cy + ch)], 'N', '1')                      # policy -> customer
ix, iy, iw, ih = box('Insurer'); edge([(px, py + 120), (ix + iw, py + 120)], 'N', '1')  # policy -> insurer
prx, pry, prw, prh = box('Product'); edge([(px, py + 220), (px - 40, py + 220), (px - 40, pry + 40), (prx + prw, pry + 40)], 'N', '1')
rx, ry, rw, rh = box('Renewal'); edge([(rx, ry + 80), (px + pw, ry + 80)], 'N', '1')    # renewal -> policy
ux, uy, uw, uh = box('User')
edge([(rx + rw, ry + 170), (ux, ry + 170)], 'N', '0..1')                    # renewal assignedTo -> user
edge([(lx + 150, ly + lh), (ux + 150, uy)], 'N', '0..1')                   # lead assignedTo -> user
bx, by, bw, bh = box('ImportBatch'); edge([(px + 150, py + ph), (bx + 150, by)], 'N', '0..1', dash=True)  # policy.source.batch
ax, ay, aw, ah = box('AuditLog'); edge([(ax + aw, ay + 60), (ux + 30, ay + 60), (ux + 30, uy + uh)], 'N', '0..1')
for name, (x, y, coll, fields) in ENT.items():
    _, _, w, h = box(name)
    o(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="#fff" stroke="#334155" stroke-width="1.4"/>')
    o(f'<path d="M{x},{y+8} a8,8 0 0 1 8,-8 h{w-16} a8,8 0 0 1 8,8 v{HEAD-8} h-{w} z" fill="#134e4a"/>')
    o(f'<text x="{x+12}" y="{y+22}" font-size="15" font-weight="700" fill="#fff">{name}</text>')
    o(f'<text x="{x+w-12}" y="{y+22}" font-size="11.5" fill="#ccfbf1" text-anchor="end">{coll}</text>')
    for i, (f, t, k) in enumerate(fields):
        yy = y + HEAD + 15 + i * ROW
        if k:
            o(f'<text x="{x+10}" y="{yy}" font-size="9.5" font-weight="700" fill="{COL[k]}">{k}</text>')
        o(f'<text x="{x+40}" y="{yy}" font-size="12" font-weight="600" fill="#0f172a">{f}</text>')
        t = t.replace('→', '→').replace('&', '&amp;')
        o(f'<text x="{x+w-10}" y="{yy}" font-size="10.5" fill="#475569" text-anchor="end">{t if len(t) < 34 else t[:32] + "…"}</text>')
# legend
lx0, ly0 = 1220, 960
o(f'<rect x="{lx0}" y="{ly0}" width="250" height="150" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>')
o(f'<text x="{lx0+12}" y="{ly0+22}" font-size="13" font-weight="700" fill="#0f172a">Key</text>')
for i, (k, d) in enumerate([('PK', 'primary key'), ('FK', 'reference (ObjectId ref)'), ('UK', 'unique index'), ('IX', 'index for queries'), ('EMB', 'embedded sub-documents')]):
    o(f'<text x="{lx0+12}" y="{ly0+44+i*19}" font-size="10" font-weight="700" fill="{COL[k]}">{k}</text><text x="{lx0+46}" y="{ly0+44+i*19}" font-size="12" fill="#334155">{d}</text>')
o(f'<text x="{lx0+12}" y="{ly0+142}" font-size="11" fill="#475569">Dashed: optional link · … = enum cut</text>')
o('</svg>')
here = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(here, 'er-diagram.svg'), 'w').write('\n'.join(out))
print('ok')
