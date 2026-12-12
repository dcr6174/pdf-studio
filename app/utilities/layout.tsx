import type {ReactNode} from 'react';
import './utility-surfaces.css';

export default function UtilityLayout({children}:{children:ReactNode}){
 return <div className="utility-surface">{children}</div>;
}
