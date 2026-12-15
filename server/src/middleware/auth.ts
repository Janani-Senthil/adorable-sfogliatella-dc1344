import { Request,Response,NextFunction } from 'express'; import jwt from 'jsonwebtoken';
export interface AuthRequest extends Request { user?: {id:number; role:string; departmentId?:number|null} }
export function authenticate(req:AuthRequest,res:Response,next:NextFunction){const h=req.headers.authorization; if(!h?.startsWith('Bearer ')) return res.status(401).json({message:'Authentication required'}); try{req.user=jwt.verify(h.slice(7),process.env.JWT_SECRET||'dev-secret') as any; next()}catch{return res.status(401).json({message:'Invalid or expired token'})}}
export function authorize(...roles:string[]){return (req:AuthRequest,res:Response,next:NextFunction)=>{if(!req.user||!roles.includes(req.user.role)) return res.status(403).json({message:'Forbidden'}); next()}}
