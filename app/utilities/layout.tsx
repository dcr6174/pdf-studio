import CollectionLayout from '@/components/collection-layout';
import type {ReactNode} from 'react';
import './utility-surfaces.css';

export default function UtilityLayout({children}:{children:ReactNode}){
 return <CollectionLayout><div className="utility-surface">{children}</div></CollectionLayout>;
}
