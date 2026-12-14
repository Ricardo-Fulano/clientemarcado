'use client'
import {useRef,useState} from 'react'
import {prepareCsv} from '../lib/mp3/b114c-csv'
const words={
 partial:['Importação interrompida. Confirmados nesta tentativa','Import interrupted. Confirmed in this attempt','Importación interrumpida. Confirmados en este intento','Importation interrompue. Confirmés dans cette tentative','Import unterbrochen. In diesem Versuch bestätigt','Importazione interrotta. Confermati in questo tentativo'],
 retry:['Tente novamente o mesmo lote; registros já gravados serão preservados.','Retry the same batch; saved records will be preserved.','Reintenta el mismo lote; los registros guardados se conservarán.','Réessayez le même lot ; les enregistrements sauvegardés seront conservés.','Wiederholen Sie dasselbe Los; gespeicherte Einträge bleiben erhalten.','Riprova lo stesso lotto; i record salvati saranno conservati.'],
 title:['Abastecer banco por CSV','Fill product bank from CSV','Abastecer banco por CSV','Alimenter la base par CSV','Produktbank per CSV füllen','Alimenta il catalogo da CSV'],
 select:['CSV oficial da Shopee (até 2 arquivos)','Official Shopee CSV (up to 2 files)','CSV oficial de Shopee (hasta 2 archivos)','CSV officiel Shopee (2 fichiers max.)','Offizielle Shopee-CSV (bis 2 Dateien)','CSV ufficiale Shopee (fino a 2 file)'],
 date:['Data do feed','Feed date','Fecha del feed','Date du flux','Feed-Datum','Data del feed'],
 batch:['Lote de seleção','Selection batch','Lote de selección','Lot de sélection','Auswahllos','Lotto di selezione'],
 count:['Quantidade (até 500)','Quantity (up to 500)','Cantidad (hasta 500)','Quantité (500 max.)','Anzahl (bis 500)','Quantità (fino a 500)'],
 prepare:['Preparar lote','Prepare batch','Preparar lote','Préparer le lot','Auswahl vorbereiten','Prepara lotto'],
 progress:['Lendo CSV','Reading CSV','Leyendo CSV','Lecture CSV','CSV wird gelesen','Lettura CSV'],
 rights:['Confirmo que posso reutilizar estes dados e imagens.','I confirm permission to reuse these data and images.','Confirmo que puedo reutilizar estos datos e imágenes.','Je confirme avoir le droit de réutiliser ces données et images.','Ich bestätige die Erlaubnis zur Wiederverwendung der Daten und Bilder.','Confermo di poter riutilizzare dati e immagini.'],
 publish:['Abastecer banco','Fill product bank','Abastecer banco','Alimenter la base','Produktbank füllen','Alimenta catalogo'],
 stats:['Lidos / elegíveis / selecionados','Read / eligible / selected','Leídos / elegibles / seleccionados','Lus / admissibles / sélectionnés','Gelesen / geeignet / ausgewählt','Letti / idonei / selezionati'],
 result:['Novos / atualizados / preservados','New / updated / preserved','Nuevos / actualizados / conservados','Nouveaux / actualisés / conservés','Neu / aktualisiert / erhalten','Nuovi / aggiornati / conservati'],
 error:['Não foi possível concluir. Confira o arquivo, a data e a instalação do SQL B114C.','Could not complete. Check the file, date and B114C SQL installation.','No se pudo completar. Revisa archivo, fecha y SQL B114C.','Impossible de terminer. Vérifiez fichier, date et SQL B114C.','Nicht abgeschlossen. Datei, Datum und B114C-SQL prüfen.','Impossibile completare. Verifica file, data e SQL B114C.'],
 empty:['Nenhum produto elegível.','No eligible products.','Ningún producto elegible.','Aucun produit admissible.','Keine geeigneten Produkte.','Nessun prodotto idoneo.'],
 busy:['Abastecendo…','Importing…','Importando…','Importation…','Import läuft…','Importazione…'],
 note:['Leitura local. Preços e notas do arquivo; sem comissão inventada.','Local reading. File prices and ratings; no invented commission.','Lectura local. Precios y notas del archivo; sin comisión inventada.','Lecture locale. Prix et notes du fichier; aucune commission inventée.','Lokale Verarbeitung. Preise und Bewertungen aus der Datei; keine erfundene Provision.','Lettura locale. Prezzi e voti del file; nessuna commissione inventata.']
};
type Prepared=Awaited<ReturnType<typeof prepareCsv>>;
export default function MP3CsvAdmin({language,disabled,send,onDone}:{language:number;disabled:boolean;send:(body:Record<string,unknown>)=>Promise<{inserted:number;updated:number;skipped:number}>;onDone:()=>void}){
 const t=(k:keyof typeof words)=>words[k][language]||words[k][0];const [files,setFiles]=useState<File[]>([]),[date,setDate]=useState(''),[limit,setLimit]=useState(500),[batch,setBatch]=useState(1),[prepared,setPrepared]=useState<Prepared|null>(null),[rights,setRights]=useState(false),[working,setWorking]=useState(false),[publishing,setPublishing]=useState(false),[percent,setPercent]=useState(0),[message,setMessage]=useState('');const lock=useRef(false);const [confirmed,setConfirmed]=useState(0);
 const reset=()=>{setPrepared(null);setRights(false);setMessage('')};const today=new Date().toISOString().slice(0,10),minimum=new Date(Date.now()-7*86400000).toISOString().slice(0,10);
 async function prepare(){if(lock.current||disabled||!files.length)return;lock.current=true;setWorking(true);reset();setPercent(0);try{const p=await prepareCsv(files,limit,setPercent,(batch-1)*500);setPrepared(p);if(!p.products.length)setMessage(t('empty'));}catch{setMessage(t('error'));}finally{lock.current=false;setWorking(false);}}
 async function publish(){
  if(lock.current||disabled||!prepared?.products.length||!rights||date<minimum||date>today)return;
  lock.current=true;setPublishing(true);setMessage('');setConfirmed(0);
  const products=prepared.products;let processed=0,inserted=0,updated=0,skipped=0;
  try{
   // Sequential requests: preserve the database RPC's atomicity per chunk, no concurrent writes.
   for(let i=0;i<products.length;i+=50){
    const chunk=products.slice(i,i+50);
    const d=await send({op:'csv_admin_import',feedDate:date,rights:true,products:chunk});
    const counts=[d.inserted,d.updated,d.skipped];
    if(counts.some(n=>!Number.isSafeInteger(n)||n<0)||counts.reduce((a,b)=>a+b,0)!==chunk.length)throw Error('csv_response_invalid');
    inserted+=d.inserted;updated+=d.updated;skipped+=d.skipped;processed+=chunk.length;setConfirmed(processed);
   }
   setMessage(`${t('result')}: ${inserted} / ${updated} / ${skipped}`);setPrepared(null);setRights(false);onDone();
  }catch(e){
   const code=e instanceof Error&&/^[a-z][a-z0-9_]{0,40}$/.test(e.message)?e.message:'csv_import_failed';
   console.info('[B114C1 CSV]',JSON.stringify({code,confirmed:processed,total:products.length}));
   setMessage(`${t('partial')}: ${processed}/${products.length}. ${t('retry')} (${code})`);
   // Keep the prepared products and authorization for a safe explicit retry.
   onDone();
  }finally{lock.current=false;setPublishing(false);}
 }

 const blocked=working||publishing||disabled;
 return <section className="mp90-settings mp102-accounts"><details><summary style={{cursor:'pointer',fontWeight:600}}>{t('title')}</summary><div className="mp102-config-form" style={{marginTop:12}}><small>{t('note')}</small><label>{t('select')}<input type="file" accept=".csv,text/csv" multiple disabled={blocked} onChange={e=>{const f=Array.from(e.currentTarget.files||[]);setFiles(f);setBatch(1);reset();const dates=f.map(x=>x.name.match(/_(\d{4})(\d{2})(\d{2})T\d{6}/)).map(m=>m?`${m[1]}-${m[2]}-${m[3]}`:'');setDate(dates.length&&dates[0]&&dates.every(d=>d===dates[0])?dates[0]:'');}}/></label><label>{t('date')}<input type="date" value={date} min={minimum} max={today} disabled={blocked} onChange={e=>{setDate(e.currentTarget.value);setRights(false)}}/></label><label>{t('count')}<select value={limit} disabled={blocked} onChange={e=>{setLimit(Number(e.currentTarget.value));reset()}}>{[100,250,500].map(n=><option key={n} value={n}>{n}</option>)}</select></label><label>{t('batch')}<select value={batch} disabled={blocked} onChange={e=>{setBatch(Number(e.currentTarget.value));reset()}}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label><button type="button" className="mp89-primary" disabled={blocked||!files.length||files.length>2} onClick={()=>void prepare()}>{working?`${t('progress')} ${percent}%`:t('prepare')}</button>{prepared&&<><small>{t('stats')}: {prepared.rows.toLocaleString()} / {prepared.eligible.toLocaleString()} / {prepared.products.length.toLocaleString()}</small><small>{prepared.products.slice(0,3).map(p=>p.title).join(' · ')}</small><label style={{display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" style={{width:'auto'}} checked={rights} disabled={blocked} onChange={e=>setRights(e.currentTarget.checked)}/>{t('rights')}</label><button type="button" className="mp89-primary" disabled={blocked||!rights||!prepared.products.length||date<minimum||date>today} onClick={()=>void publish()}>{publishing?`${t('busy')} ${confirmed}/${prepared.products.length}`:t('publish')}</button></>}{message&&<small role="status">{message}</small>}</div></details></section>
}
