"""Generate er-diagram.svg for PolicyNest.
Existing collections come from backend/src/models in the team's app; NEW ones are the
capstone additions. Run: python3 docs/design/src/er_diagram.py, then node docs/design/src/render.js er-"""
import os
CW, BW = 372, 330           # column pitch, box width
X0, Y0 = 40, 120
ROWS_Y = [Y0, 560, 1010, 1380]
W, H = 40 + CW * 5, 1700
NEW = {'Insurer', 'Lead', 'Consent', 'AuditLog', 'ImportBatch'}
# name: (col, row, collection, fields[(name, type, key)])
ENT = {
 'Contact':  (0, 0, 'contacts', [('_id','ObjectId','PK'),('name · phone','String, required',''),('email','String',''),('policyType','String',''),('message','String, required',''),('status','new | contacted | closed','')]),
 'Consent':  (1, 0, 'consents', [('_id','ObjectId','PK'),('customerId','→ Customer','FK'),('channel','phone | sms | email',''),('status','granted | withdrawn',''),('source · note','String',''),('recordedBy','→ User','FK'),('at','Date','IX')]),
 'Customer': (2, 0, 'customers', [('_id','ObjectId','PK'),('name','String, required',''),('phone','String, required (+61)',''),('email','String, lower',''),('dob · address','Date · String',''),('groupCode','family group key','IX'),('notes','String',''),('createdBy','→ User','FK'),('name+phone+email','text index','IX')]),
 'Lead':     (3, 0, 'leads', [('_id','ObjectId','PK'),('customerId','→ Customer','FK'),('groupCode','String',''),('rule','renewal | cross-sell | lapsed | enquiry','UK'),('ruleKey','unique with rule','UK'),('reasons[]','String',''),('score','0–100','IX'),('scoreBreakdown[]','factor, points, reason','EMB'),('status','new | assigned | contacted | won | lost',''),('assignedTo','→ User','FK'),('outcome','result, note, at, by','EMB')]),
 'Insurer':  (4, 0, 'insurers', [('_id','ObjectId','PK'),('name','String, unique (AU brand)','UK'),('lines[]','health | motor | life | pa | home | sme',''),('aliases[]','register spellings',''),('active','Boolean','')]),
 'GroupDocument': (0, 1, 'groupdocuments', [('_id','ObjectId','PK'),('groupCode','String, upper','IX'),('name','String, required',''),('dept','general | health | motor… ',''),('url · publicId','Cloudinary file',''),('policyId','→ Policy (optional)','FK'),('uploadedBy','→ User','FK')]),
 'Claim':    (1, 1, 'claims', [('_id','ObjectId','PK'),('customerId','→ Customer, required','FK'),('policyId','→ Policy, required','FK'),('claimType','String, required',''),('dateOfClaim','Date, required',''),('claimAmount','Number (AUD)',''),('status','submitted | under_review | …',''),('notes[]','text, addedBy → User, at','EMB'),('updatedBy','→ User','FK')]),
 'Policy':   (2, 1, 'policies', [('_id','ObjectId','PK'),('customerId','→ Customer, required','FK'),('type','health | motor | … (AU lines)',''),('company','→ Insurer (was fixed list)','FK'),('policyNumber','String, required','IX'),('vehicleNumber','String (rego)',''),('agentName · code · agency','String',''),('premium · sumInsured','Number (AUD)',''),('startDate · endDate','Date, required','IX'),('documents[]','name, url, publicId','EMB'),('status','active | expired | renewed | cancelled','IX'),('renewalStatus','pending | called | quote_sent | …',''),('renewalNote · notes','String',''),('reminderSent · twoDayAlertSent','Boolean',''),('createdBy','→ User','FK')]),
 'PolicyQuotation': (3, 1, 'policyquotations', [('_id','ObjectId','PK'),('policyId','→ Policy, required','FK'),('customerId','→ Customer','FK'),('company','String, required',''),('premium · sumInsured','Number (AUD)',''),('commissionRate','% ',''),('commissionAmount','auto-calculated',''),('selected','Boolean',''),('createdBy','→ User','FK')]),
 'Contest':  (4, 1, 'contests', [('_id','ObjectId','PK'),('name','String, required',''),('startDate · endDate','Date',''),('status','active | completed',''),('targetPremium','Number',''),('createdBy','→ User','FK')]),
 'ImportBatch': (0, 2, 'importbatches', [('_id','ObjectId','PK'),('fileName','String (file not kept)',''),('uploadedBy','→ User','FK'),('summary','counts',''),('issues[]','sheet, row, field, message','EMB')]),
 'Collection': (1, 2, 'collections', [('_id','ObjectId','PK'),('customerId','→ Customer, required','FK'),('policyId','→ Policy, required','FK'),('amount · dueAmount','Number (AUD)',''),('mode','cash | card | BPAY | transfer',''),('date','Date',''),('status','pending | received | partial | overdue',''),('reference · notes','String',''),('collectedBy','→ User','FK')]),
 'DailyLog': (2, 2, 'dailylogs', [('_id','ObjectId','PK'),('userId','→ User, required','FK'),('date','YYYY-MM-DD (unique with user)','UK'),('callsAttended','Number',''),('activities[]','time, action, note','EMB')]),
 'Commission': (3, 2, 'commissions', [('_id','ObjectId','PK'),('policyId','→ Policy, required','FK'),('customerId','→ Customer, required','FK'),('policy snapshot','number, type, premium, dates',''),('company · customerName','String (snapshot)',''),('commissionType','agent | ado | contest | standard',''),('contestId','→ Contest','FK'),('percent · amount','Number',''),('status','pending | paid',''),('createdBy','→ User','FK')]),
 'AuditLog': (4, 2, 'auditlogs', [('_id','ObjectId','PK'),('at','Date','IX'),('user','→ User','FK'),('action','view | create | update | delete',''),('entity · entityId','any collection','IX'),('summary · ip','String','')]),
 'Reminder': (1, 3, 'reminders', [('_id','ObjectId','PK'),('userId','→ User, required','FK'),('title','String, required',''),('dueDate · dueTime','String',''),('customerName · phone','String',''),('priority','low | medium | high',''),('done','Boolean','')]),
 'User':     (2, 3, 'users', [('_id','ObjectId','PK'),('name','String, required',''),('email','String, unique','UK'),('passwordHash','bcrypt, 12 rounds',''),('role','owner | manager | renewal_ | collection_ | claim_employee',''),('isActive','Boolean',''),('lastLogin','Date','')]),
 'Escalation': (3, 3, 'escalations', [('_id','ObjectId','PK'),('fromUser','→ User, required','FK'),('toRole','manager | owner | all',''),('type','not_convinced | follow_up | callback …',''),('customerName · phone','String',''),('note · resolvedNote','String',''),('status','pending | seen | resolved',''),('resolvedBy','→ User','FK')]),
}
ROW, HEAD = 19, 34
def geo(n):
    c, r, _, f = ENT[n]
    return X0 + c * CW, ROWS_Y[r], BW, HEAD + ROW * len(f) + 8
COL = {'PK': '#b45309', 'FK': '#0f766e', 'UK': '#7c3aed', 'IX': '#64748b', 'EMB': '#2563eb'}
o = []
o.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Inter, Segoe UI, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>')
o.append('<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#475569"/></marker></defs>')
o.append('<text x="40" y="46" font-size="26" font-weight="700" fill="#1a2d70">PolicyNest database schema (ER diagram)</text>')
o.append('<text x="40" y="74" font-size="14" fill="#334155">MongoDB. Navy headers: collections already in the team’s app (backend/src/models). Orange headers: capstone additions. Every “→” field is a reference; lines show the main ones with cardinality. Gantt 2.3</text>')
def clip(n, tx, ty):
    x, y, w, h = geo(n); cx, cy = x + w / 2, y + h / 2
    dx, dy = tx - cx, ty - cy
    s = min(abs((w / 2) / dx) if dx else 9e9, abs((h / 2) / dy) if dy else 9e9)
    return cx + dx * s, cy + dy * s
def link(a, b, la='N', lb='1', dash=False):
    xa, ya, wa, ha = geo(a); xb, yb, wb, hb = geo(b)
    ca, cb = (xa + wa / 2, ya + ha / 2), (xb + wb / 2, yb + hb / 2)
    p1, p2 = clip(a, *cb), clip(b, *ca)
    o.append(f'<line x1="{p1[0]:.0f}" y1="{p1[1]:.0f}" x2="{p2[0]:.0f}" y2="{p2[1]:.0f}" stroke="#475569" stroke-width="1.6" {"stroke-dasharray=\"6 4\"" if dash else ""} marker-end="url(#ar)"/>')
    o.append(f'<text x="{p1[0]+6:.0f}" y="{p1[1]-6:.0f}" font-size="13" font-weight="700" fill="#0f172a">{la}</text>')
    o.append(f'<text x="{p2[0]+6:.0f}" y="{p2[1]-8:.0f}" font-size="13" font-weight="700" fill="#0f172a">{lb}</text>')
for a, b, *rest in [('Policy','Customer'),('Lead','Customer'),('Consent','Customer'),('Claim','Policy'),('PolicyQuotation','Policy'),
                    ('Collection','Policy'),('Commission','Policy'),('Commission','Contest','N','0..1'),('DailyLog','User'),
                    ('Reminder','User'),('Escalation','User'),('Policy','Insurer','N','1',True),('Lead','Insurer','N','0..1',True)]:
    if (a, b) == ('Lead', 'Insurer'): continue
    if (a, b) == ('Policy', 'Insurer'):
        # route above the Lead box
        px, py, pw, ph = geo('Policy'); ix, iy, iw, ih = geo('Insurer')
        o.append(f'<path d="M{px+pw-40},{py} L{px+pw-40},{py-30} L{ix+iw/2},{py-30} L{ix+iw/2},{iy+ih}" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4" marker-end="url(#ar)"/>')
        o.append(f'<text x="{px+pw-34}" y="{py-8}" font-size="13" font-weight="700">N</text><text x="{ix+iw/2+6}" y="{iy+ih+18}" font-size="13" font-weight="700">1</text>')
        continue
    link(a, b, *rest)
for n, (c, r, coll, fields) in ENT.items():
    x, y, w, h = geo(n); head = '#c2410c' if n in NEW else '#1a2d70'
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="#fff" stroke="{"#c2410c" if n in NEW else "#334155"}" stroke-width="1.5" {"stroke-dasharray=\"7 3\"" if n in NEW else ""}/>')
    o.append(f'<path d="M{x},{y+8} a8,8 0 0 1 8,-8 h{w-16} a8,8 0 0 1 8,8 v{HEAD-8} h-{w} z" fill="{head}"/>')
    o.append(f'<text x="{x+12}" y="{y+22}" font-size="15.5" font-weight="700" fill="#fff">{n}{" (NEW)" if n in NEW else ""}</text>')
    o.append(f'<text x="{x+w-12}" y="{y+22}" font-size="11.5" fill="#e0e7ff" text-anchor="end">{coll}</text>')
    for i, (f, t, k) in enumerate(fields):
        yy = y + HEAD + 15 + i * ROW
        if k: o.append(f'<text x="{x+9}" y="{yy}" font-size="9.5" font-weight="700" fill="{COL[k]}">{k}</text>')
        o.append(f'<text x="{x+40}" y="{yy}" font-size="12" font-weight="600" fill="#0f172a">{f}</text>')
        t = t.replace('&', '&amp;'); t = t if len(t) <= 30 else t[:29] + '…'
        o.append(f'<text x="{x+w-10}" y="{yy}" font-size="10.5" fill="#475569" text-anchor="end">{t}</text>')
# family group note + legend
gx, gy = X0, ROWS_Y[3]
o.append(f'<rect x="{gx}" y="{gy}" width="{BW}" height="200" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-dasharray="4 4"/>')
o.append(f'<text x="{gx+12}" y="{gy+24}" font-size="14" font-weight="700" fill="#0f172a">Family group (groupCode)</text>')
for i, line in enumerate(['Not its own collection: the register’s', 'GROUP CODE is stored on each customer', 'and on group documents. The Family', 'Groups screen aggregates customers,', 'policies and documents by this code,', 'so one family can hold policies with', 'many insurers and departments.']):
    o.append(f'<text x="{gx+12}" y="{gy+48+i*20}" font-size="12" fill="#334155">{line}</text>')
lx, ly = X0 + 4 * CW, ROWS_Y[3]
o.append(f'<rect x="{lx}" y="{ly}" width="{BW}" height="200" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>')
o.append(f'<text x="{lx+12}" y="{ly+24}" font-size="14" font-weight="700" fill="#0f172a">Key</text>')
for i, (k, d) in enumerate([('PK','primary key'),('FK','reference (ObjectId ref)'),('UK','unique index'),('IX','index for queries'),('EMB','embedded sub-documents')]):
    o.append(f'<text x="{lx+12}" y="{ly+48+i*20}" font-size="10" font-weight="700" fill="{COL[k]}">{k}</text><text x="{lx+48}" y="{ly+48+i*20}" font-size="12" fill="#334155">{d}</text>')
o.append(f'<text x="{lx+12}" y="{ly+160}" font-size="11.5" fill="#475569">Dashed line: optional or new link.</text>')
o.append(f'<text x="{lx+12}" y="{ly+180}" font-size="11.5" fill="#475569">createdBy → User lines left out for clarity.</text>')
o.append('</svg>')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'er-diagram.svg'), 'w').write('\n'.join(o))
print('ok')
