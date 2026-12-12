const samplePng='iVBORw0KGgoAAAANSUhEUgAAAGAAAAAwCAYAAADuFn/PAAAAmElEQVR4nO3ZwQmAQAwAQRUbESu1LT/2ZANaxTGgOwWEwJJX5vvanmmA/TxGjP2cRS/wdwXACoAVACsAVgCsAFgBsAJgBcAKgBUAKwBWAKwAWAGwAmAFwAqAFQBbe55bXQBWAKwAWAGwAmAFwAqAFQArAFYArABYAbACYAXACoAVACsAVgCsAFgBsAJgBcAKgBUAKwBWAOwFN4oF70kxqykAAAAASUVORK5CYII=';
export const officeB29Photos=()=>[new File([Uint8Array.from(atob(samplePng),c=>c.charCodeAt(0))],'exhibit.png',{type:'image/png'})];
export const officeB29Markdown=()=>[new File(['# Museum handoff\n- Check the keys\n- Keep the original schedule\n'],'handoff.md',{type:'text/markdown'})];
export const officeB29Csv=()=>[new File(['item,code\nPaper,00048\nFolder,00102\n'],'inventory.csv',{type:'text/csv'})];
