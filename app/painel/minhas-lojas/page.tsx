'use client'
import {useEffect} from 'react'
// Compatibilidade com favoritos e links anteriores, inclusive fragmentos de captura.
export default function LegacyProducts(){useEffect(()=>{window.location.replace('/painel/produtos'+window.location.search+window.location.hash)},[]);return null}
