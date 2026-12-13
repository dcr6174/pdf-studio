'use client';
import {createContext} from 'react';

// The homepage deliberately keeps its own navigation and keyboard shortcuts.
export const CollectionContext=createContext<{path:string;tool:string}|null>(null);
