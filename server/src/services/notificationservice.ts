import { PrismaClient } from '@prisma/client';
const prisma=new PrismaClient();
export async function notify(userId:number,complaintId:number|null,message:string){await prisma.notification.create({data:{userId,complaintId,message}})}
