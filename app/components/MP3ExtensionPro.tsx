'use client'
import {useState} from 'react'
import {supabase} from '../lib/supabase'
import {ChevronDown,Download} from 'lucide-react'
const labels={
 title:['Extensão MiniPage Pro','MiniPage Pro extension','Extensión MiniPage Pro','Extension MiniPage Pro','MiniPage Pro-Erweiterung','Estensione MiniPage Pro'],
 sub:['Administrador · Computador','Admin only · Desktop','Administrador · Ordenador','Administrateur · Ordinateur','Nur Administrator · Computer','Amministratore · Computer'],
 download:['Baixar extensão','Download extension','Descargar extensión','Télécharger l’extension','Erweiterung herunterladen','Scarica estensione'],
 steps:['Extraia o ZIP. No Edge, abra edge://extensions; no Chrome, chrome://extensions. Ative o modo de desenvolvedor, clique em Carregar sem compactação e selecione a pasta MiniPage_Extensao_Pro_12328. Desative outras versões da extensão para evitar conflito. Volte a Produtos e atualize a página.','Extract the ZIP. Open edge://extensions or chrome://extensions, enable Developer mode, click Load unpacked and select MiniPage_Extensao_Pro_12328. Disable other versions to avoid conflicts. Refresh Products.','Extrae el ZIP. Abre edge://extensions o chrome://extensions, activa el modo desarrollador, pulsa Cargar descomprimida y selecciona MiniPage_Extensao_Pro_12328. Desactiva otras versiones y actualiza Productos.','Décompressez le ZIP. Ouvrez edge://extensions ou chrome://extensions, activez le mode développeur, cliquez sur Charger l’extension non empaquetée et sélectionnez MiniPage_Extensao_Pro_12328. Désactivez les autres versions et actualisez Produits.','Entpacke die ZIP-Datei. Öffne edge://extensions oder chrome://extensions, aktiviere den Entwicklermodus, wähle Entpackte Erweiterung laden und MiniPage_Extensao_Pro_12328. Deaktiviere andere Versionen und lade Produkte neu.','Estrai lo ZIP. Apri edge://extensions o chrome://extensions, attiva la modalità sviluppatore, scegli Carica estensione non pacchettizzata e MiniPage_Extensao_Pro_12328. Disattiva altre versioni e aggiorna Prodotti.'],
 use:['Cole o link do produto em Adicionar produto, confira os dados e salve.','Paste the product link in Add product, review and save.','Pega el enlace en Añadir producto, revisa y guarda.','Collez le lien dans Ajouter un produit, vérifiez et enregistrez.','Produktlink unter Produkt hinzufügen einfügen, prüfen und speichern.','Incolla il link in Aggiungi prodotto, controlla e salva.'],
 done:['Download solicitado. Siga as instruções abaixo.','Download requested. Follow the instructions below.','Descarga solicitada. Sigue las instrucciones.','Téléchargement demandé. Suivez les instructions.','Download angefordert. Folge der Anleitung.','Download richiesto. Segui le istruzioni.'],
 error:['Não foi possível baixar. Confira seu acesso administrativo e tente novamente.','Download failed. Check admin access and retry.','Error de descarga. Comprueba el acceso de administrador.','Échec du téléchargement. Vérifiez l’accès administrateur.','Download fehlgeschlagen. Prüfe den Administratorzugang.','Download non riuscito. Verifica l’accesso amministratore.']
} as const
export default function MP3ExtensionPro({actor,language}:{actor:string;language:number}){
 const [busy,setBusy]=useState(false),[status,setStatus]=useState<'done'|'error'|null>(null);
 const t=(k:keyof typeof labels)=>labels[k][language]||labels[k][0];
 async function download(){if(busy)return;setBusy(true);setStatus(null);try{
 const {data:{session}}=await supabase.auth.getSession();if(!session||session.user.id!==actor)throw Error('session');
 const r=await fetch('/api/mp3/offer-group',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'extension_download'}),cache:'no-store'});
 const d=await r.json();if(!r.ok||d.ok!==true||typeof d.zip!=='string'||d.zip.length>500000)throw Error('download');
 const raw=atob(d.zip),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
 const a=document.createElement('a');a.href=url;a.download='MiniPage_Extensao_Pro_12328.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);setStatus('done');
 }catch{setStatus('error')}finally{setBusy(false)}}
 return <section className="mp90-settings" style={{display:'grid',gap:8}}><details><summary style={{cursor:'pointer',listStyle:'none',display:'flex',alignItems:'center',gap:8}}><Download size={16} color="#C9FA45"/><strong>{t('title')}</strong><small style={{marginLeft:'auto'}}>{t('sub')}</small><ChevronDown size={15}/></summary><div style={{display:'grid',gap:10,paddingTop:12}}><button type="button" className="mp89-primary" disabled={busy} onClick={()=>void download()}><Download size={16}/>{t('download')}</button>{status&&<small role="status">{t(status)}</small>}<small style={{lineHeight:1.55}}>{t('steps')}</small><small>{t('use')}</small></div></details></section>
}
