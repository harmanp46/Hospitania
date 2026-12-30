import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import pool from './db.js';
dotenv.config();
const app = express();
app.use(helmet());
app.use(cors({origin:process.env.CLIENT_ORIGIN || 'http://localhost:5173'}));
app.use(express.json({limit:'20kb'}));
app.use(rateLimit({windowMs:15*60*1000,limit:200}));

app.get('/api/health', async (_req,res) => {
 try { await pool.query('SELECT 1'); res.json({status:'ok',database:'connected'}); }
 catch { res.status(503).json({status:'error',message:'Database unavailable'}); }
});
app.get('/api/products', async (req,res) => {
 try {
  const search=String(req.query.search||'').trim().slice(0,100);
  const category=String(req.query.category||'').trim().slice(0,80);
  const where=[], values=[];
  if(search){where.push('(name LIKE ? OR brand LIKE ? OR description LIKE ?)');values.push(`%${search}%`,`%${search}%`,`%${search}%`);}
  if(category && category!=='All'){where.push('category=?');values.push(category);}
  const [products]=await pool.execute(`SELECT id,name,brand,category,description,price,stock,requires_prescription FROM products ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY name`,values);
  res.json({products});
 } catch(e){console.error(e);res.status(500).json({message:'Unable to load products'});}
});
app.post('/api/orders', async (req,res) => {
 const {customerName,email,address,items}=req.body||{};
 if(typeof customerName!=='string'||customerName.trim().length<2||customerName.length>120||
 !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email||''))||
 typeof address!=='string'||address.trim().length<8||address.length>1000||
 !Array.isArray(items)||items.length<1||items.length>30)
 return res.status(400).json({message:'Enter valid demo customer details and cart items.'});
 const normalized=[];
 for(const item of items){const productId=Number(item.productId),quantity=Number(item.quantity);
  if(!Number.isInteger(productId)||productId<1||!Number.isInteger(quantity)||quantity<1||quantity>10)
   return res.status(400).json({message:'Invalid product or quantity.'});
  normalized.push({productId,quantity});
 }
 const conn=await pool.getConnection();
 try {
  await conn.beginTransaction(); let total=0; const lines=[];
  for(const item of normalized){
   const [rows]=await conn.execute('SELECT id,name,price,stock,requires_prescription FROM products WHERE id=? FOR UPDATE',[item.productId]);
   if(!rows.length)throw Error('Product not found.');
   const p=rows[0]; if(p.requires_prescription)throw Error('Prescription-required demo products cannot be checked out.');
   if(p.stock<item.quantity)throw Error(`${p.name} has insufficient demo stock.`);
   total+=Number(p.price)*item.quantity; lines.push({...item,name:p.name,price:Number(p.price)});
  }
  const number=`HOSP-${Date.now()}`;
  const [result]=await conn.execute('INSERT INTO orders(order_number,customer_name,customer_email,delivery_address,total_amount) VALUES(?,?,?,?,?)',[number,customerName.trim(),email.trim(),address.trim(),total.toFixed(2)]);
  for(const line of lines){
   await conn.execute('INSERT INTO order_items(order_id,product_id,product_name,quantity,unit_price) VALUES(?,?,?,?,?)',[result.insertId,line.productId,line.name,line.quantity,line.price]);
   await conn.execute('UPDATE products SET stock=stock-? WHERE id=?',[line.quantity,line.productId]);
  }
  await conn.commit();
  res.status(201).json({message:'Demo order saved. No payment was collected and no products will be dispatched.',orderNumber:number,total:Number(total.toFixed(2)),status:'DEMO_PLACED'});
 } catch(e){await conn.rollback();res.status(400).json({message:e.message});}
 finally{conn.release();}
});
app.listen(Number(process.env.PORT||5000),()=>console.log('Hospitania API running on port '+(process.env.PORT||5000)));
