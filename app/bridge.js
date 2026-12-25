const {contextBridge,ipcRenderer,webUtils}=require('electron')
contextBridge.exposeInMainWorld('deck',{cover:f=>ipcRenderer.invoke('cover',f),pick:d=>ipcRenderer.invoke('pick',d),drop:a=>ipcRenderer.invoke('drop',a.map(f=>webUtils.getPathForFile(f))),tags:f=>ipcRenderer.invoke('tags',f),args:()=>ipcRenderer.invoke('args')})
