import { useEffect, useState } from 'react'
import api from '../lib/api'
import Link from 'next/link'

export default function Home() {
  const [products, setProducts] = useState([]);

  useEffect(()=>{ api.get('/products').then(r=>setProducts(r.data.items)) }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Produtos</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        {products.map(p => (
          <div key={p.id} style={{ width: 260, border: '1px solid #ccc', margin: 10, padding: 10 }}>
            {p.image_url && <img src={p.image_url} alt={p.title} style={{ width: '100%', height: 150, objectFit: 'cover' }} />}
            <h3>{p.title}</h3>
            <p>Preço: ${(p.price_cents/100).toFixed(2)}</p>
            {p.seller_location && <p>📍 {p.seller_location}</p>}
            {p.seller_phone && <p>📞 <a href={`https://wa.me/${p.seller_phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer">WhatsApp</a></p>}
          </div>
        ))}
      </div>
      <Link href="/add-product">Adicionar Produto</Link>
    </div>
  )
}
