'use client';
import {useEffect} from 'react';
import {installVisualViewport} from '@/lib/visual-viewport';

export function VisualViewportSync(){
 useEffect(()=>installVisualViewport(),[]);
 return null;
}
