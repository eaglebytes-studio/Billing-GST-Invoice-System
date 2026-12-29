'use client';

export default function Home(){return <main style={{fontFamily:'system-ui',maxWidth:960,margin:'80px auto',padding:24}}><p style={{color:'#0f766e',fontWeight:700}}>LEDGERPULSE GST</p><h1>Inventory, billing and GST for Indian businesses.</h1><p>FEFO stock control, tax-correct invoices, and tenant-safe operations for shops, pharmacies, and distributors.</p><div style={{display:'flex',gap:12,marginTop:28}}>{['OWNER','INVENTORY_MANAGER','CASHIER'].map(role=><button key={role} onClick={()=>location.href=`/login?role=${role}`}>Demo {role.replace('_',' ')}</button>)}</div></main>}
