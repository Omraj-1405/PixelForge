import React from 'react'
import Special from '../special/Special'
import {lookup} from './catalog'

export default function Labels({id,requestUnlock}){
 return <Special tool={{...lookup(id),icon:'crop'}} market={id} initialPage={1} requestUnlock={requestUnlock}/>
}
