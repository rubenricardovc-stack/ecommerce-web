import { useState } from 'react'
import api from '../lib/api'

export default function AddProduct() {
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [location, setLocation] = useState('')
  const [phone, setPhone] = useState('')
  const [file, setFile] = useState(null)
  const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET

  const handleFile = (e) => setFile(e.target.files[0])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) return alert('Escolha uma imagem')
    const data = new FormData()
    data.append('file', file)
    data.append('upload_preset', PRESET)
    const upload = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: data })
    const fileRes = await upload.json()
    const image_url = fileRes.secure_url
    await api.post('/admin/products', {
      title, slug: title.toLowerCase().replace(/\s+/g,'-'), description: '', price_cents: Math.round(Number(price)*100),
      image_url, seller_location: location, seller_phone: phone
    }, {
      headers: { Authorization: 'Bearer ' + (localStorage.getItem('token') || '') }
    })
    alert('Produto criado!')
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Adicionar Produto</h1>
      <form onSubmit={handleSubmit}>
        <input placeholder='Título' value={title} onChange={e=>setTitle(e.target.value)} /><br/>
        <input placeholder='Preço (por ex. 19.99)' value={price} onChange={e=>setPrice(e.target.value)} /><br/>
        <input placeholder='Localização' value={location} onChange={e=>setLocation(e.target.value)} /><br/>
        <input placeholder='Telefone' value={phone} onChange={e=>setPhone(e.target.value)} /><br/>
        <input type='file' onChange={handleFile} /><br/>
        <button type='submit'>Salvar</button>
      </form>
    </div>
  )
}
