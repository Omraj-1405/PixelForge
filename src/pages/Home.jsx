import React from 'react'
import Directory from '../suite/Directory'
import DropZone from '../components/DropZone'
export default function Home({preview,replaceDocument,requestUnlock}) {
 return <Directory home><DropZone preview={preview} setPreview={replaceDocument} requestUnlock={requestUnlock}/></Directory>
}
