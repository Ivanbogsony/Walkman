const {app,BrowserWindow,dialog,ipcMain,Menu}=require('electron'),fs=require('fs/promises'),p=require('path'),{pathToFileURL}=require('url')
const extensions=['wav','mp3','flac','ogg','m4a','aac','opus','webm']
async function scan(paths){
 let results=new Set()
 async function walk(file){
 try{
 const stat=await fs.lstat(file)
 if(stat.isDirectory()){for(let n of await fs.readdir(file))await walk(p.join(file,n))}
 else if(stat.isFile()&&extensions.includes(p.extname(file).toLowerCase().slice(1)))results.add(p.resolve(file))
 }catch{}
 }
 for(let f of paths)await walk(f)
 return [...results].map(file=>({file,url:pathToFileURL(file).href,title:p.parse(file).name,ext:p.extname(file).slice(1).toUpperCase()}))
}
ipcMain.handle('pick',async(e,dir)=>{let r=await dialog.showOpenDialog({properties:dir?['openDirectory']:['openFile','multiSelections'],filters:[{name:'Audio',extensions}]});if(r.canceled)return [];let out=await scan(r.filePaths);return out.length?out:null})
ipcMain.handle('drop',(e,a)=>scan(a))
ipcMain.handle('args',()=>scan(process.argv.slice(app.isPackaged?1:2).filter(f=>!f.startsWith('-'))))
ipcMain.handle('tags',async(e,f)=>{
 try{const {parseFile}=await import('music-metadata');let {common:c,format:b}=await parseFile(f,{skipCovers:true});return {title:c.title||p.parse(f).name,artist:c.artist||c.albumartist,album:c.album,len:b.duration,rate:b.sampleRate,bits:b.bitsPerSample}}catch{return {}}
})
app.whenReady().then(()=>{
 Menu.setApplicationMenu(null)
 let w=new BrowserWindow({width:1000,height:762,minWidth:365,minHeight:565,title:'Walkman',backgroundColor:'#080a10',icon:p.join(__dirname,process.platform==='win32'?'icon.ico':'icon.png'),webPreferences:{preload:p.join(__dirname,'bridge.js'),sandbox:true}})
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.webContents.on('will-navigate',e=>e.preventDefault())
 w.loadFile('player.html')
})
app.on('window-all-closed',()=>app.quit())
ipcMain.handle('cover',async(e,file)=>{
 try{
 if(!extensions.includes(p.extname(file).toLowerCase().slice(1)))return null
 const {parseFile,selectCover}=await import('music-metadata')
 const {common}=await parseFile(file)
 const pic=selectCover(common.picture||[])
 if(!pic||pic.data.length>12582912||!['image/jpeg','image/png','image/webp','image/jpg'].includes(pic.format))return null
 return 'data:'+pic.format+';base64,'+Buffer.from(pic.data).toString('base64')
 }catch{return null}
})
