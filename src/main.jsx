import { createRoot } from 'react-dom/client'
import Display from './Display'
import Admin from './Admin'
import './index.css'
const q = new URLSearchParams(location.search)
createRoot(document.getElementById('root')).render(q.has('admin') ? <Admin/> : <Display q={q}/>)
