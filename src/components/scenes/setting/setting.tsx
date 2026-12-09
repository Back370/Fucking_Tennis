import { Link } from 'react-router-dom'
import './setting.css'
import { useState } from 'react'

export const Setting =()=>{
    const [isRuleModal,setIsRuleModal]=useState<boolean>(false)
    
    return(
        <>
        <Link to="/menue">戻る</Link>


        </>
    )
}