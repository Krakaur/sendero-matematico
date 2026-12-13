import {readdir,readFile} from 'node:fs/promises';

const migrations=new URL('../cloudflare/migrations/',import.meta.url);

// D1's test binding requires one complete statement per prepare(), including the body of a trigger.
export async function applyMigrationSQL(db,source) {
  let sql=source.replace(/^\s*--[^\n]*/gm,'').trim();
  const statements=[];
  while(sql){
    const statement=sql.match(/^(?:CREATE\s+TRIGGER\b[\s\S]*?\bEND\s*;|[^;]+;)/i)?.[0];
    if(!statement)throw Error('No se pudo leer una sentencia completa de migración.');
    statements.push(db.prepare(statement));
    sql=sql.slice(statement.length).trimStart();
  }
  if(statements.length)await db.batch(statements);
}

export async function applyClassroomMigrations(db,{after=0,through=Infinity}={}) {
  const files=(await readdir(migrations)).filter(f=>/^\d{4}_\w+\.sql$/.test(f)).sort();
  const applied=[];
  for(const file of files){
    const number=Number(file.slice(0,4));
    if(number<=after||number>through)continue;
    await applyMigrationSQL(db,await readFile(new URL(file,migrations),'utf8'));
    applied.push(file);
  }
  return applied;
}
