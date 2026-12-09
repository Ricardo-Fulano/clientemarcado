// Only the selected authorized draft media is persisted. Never modify source URL, proof or rights.
export function selectImportGallery<T>(draft:{remote:string[];files:T[];rights:boolean},full:boolean):{remote:string[];files:T[];rights:boolean}{
 if(full)return {...draft,remote:[...draft.remote],files:[...draft.files]};
 return {...draft,remote:draft.remote.slice(0,1),files:draft.remote.length?[]:draft.files.slice(0,1)};
}
