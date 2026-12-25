import * as PE from 'pe-library'
import {Resource,Data} from 'resedit'
import fs from 'node:fs'
const exe=PE.NtExecutable.from(fs.readFileSync('new/win/Walkman.exe'))
const r=PE.NtExecutableResource.from(exe)
const icons=Data.IconFile.from(fs.readFileSync('digital/app/icon.ico')).icons.map(i=>i.data)
for(const group of Resource.IconGroupEntry.fromEntries(r.entries)){
 console.log(group.id,group.lang)
 Resource.IconGroupEntry.replaceIconsForResource(r.entries,group.id,group.lang,icons)
}
for(const v of Resource.VersionInfo.fromEntries(r.entries)){
 v.setStringValues({lang:1033,codepage:1200},{FileDescription:'Walkman Digital Music Player',ProductName:'Walkman',OriginalFilename:'Walkman.exe',InternalName:'Walkman'})
 v.outputToResourceEntries(r.entries)
}
r.outputResource(exe)
fs.writeFileSync('build/win/digital.exe',Buffer.from(exe.generate()))
