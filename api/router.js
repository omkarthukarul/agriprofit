import app from '../server/index.js';

export default function handler(req,res){
  const url=new URL(req.url,'http://localhost');
  const path=url.searchParams.get('__agp_path');
  url.searchParams.delete('__agp_path');
  if(url.pathname==='/api/router'&&path)url.pathname='/api/'+path;
  req.url=url.pathname+url.search;
  return app(req,res);
}
