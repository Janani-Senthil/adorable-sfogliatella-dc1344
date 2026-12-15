import { PrismaClient, Role, Priority, Status } from '@prisma/client'; import bcrypt from 'bcryptjs';
const prisma=new PrismaClient();
async function main(){
 await prisma.auditLog.deleteMany(); await prisma.notification.deleteMany(); await prisma.reopenRequest.deleteMany(); await prisma.feedback.deleteMany(); await prisma.complaintUpdate.deleteMany(); await prisma.attachment.deleteMany(); await prisma.complaint.deleteMany(); await prisma.clusterSupporter.deleteMany(); await prisma.complaintCluster.deleteMany(); await prisma.category.deleteMany(); await prisma.department.deleteMany(); await prisma.user.deleteMany();
 const dpt=await prisma.department.createMany({data:[{name:'Water Board'},{name:'Electrical Department'},{name:'Roads Department'},{name:'Hostel Administration'},{name:'Academic Department'},{name:'Sanitation Department'},{name:'General Administration'}]});
 const depts=await prisma.department.findMany();
 for(const [i,name] of ['Water','Electricity','Roads','Hostel','Academic','Sanitation','Others'].entries()) await prisma.category.create({data:{name,departmentId:depts[i].id,slaDays:[3,3,5,4,5,2,7][i]}});
 const pw=await bcrypt.hash('Password@123',10);
 const admin=await prisma.user.create({data:{name:'Admin User',email:'admin@resolveit.local',passwordHash:pw,role:Role.ADMIN}});
 await prisma.user.create({data:{name:'Higher Authority',email:'authority@resolveit.local',passwordHash:pw,role:Role.HIGHER_AUTHORITY}});
 for(const [i,n] of [['water.officer@resolveit.local','Water Officer'],['roads.officer@resolveit.local','Roads Officer']] as [string,string][]) await prisma.user.create({data:{name:n,email:i,passwordHash:pw,role:Role.OFFICER,departmentId:depts[i==='water.officer@resolveit.local'?0:2].id}});
 const user=await prisma.user.create({data:{name:'Demo Student',email:'user@resolveit.local',phone:'9876543210',passwordHash:pw,role:Role.COMPLAINANT}});
 const cats=await prisma.category.findMany();
 const samples=[['No drinking water supply','Water supply stopped for three days',cats[0].id,Priority.HIGH,13.0827,80.2707],['Street light not working','Dangerous dark stretch near hostel',cats[1].id,Priority.URGENT,13.085,80.275],['Road pothole','Large pothole on main road',cats[2].id,Priority.MEDIUM,13.078,80.268],['Hostel room repair','Ceiling leakage in room',cats[3].id,Priority.MEDIUM,13.09,80.28],['Garbage not collected','Waste pile attracting pests',cats[5].id,Priority.HIGH,13.075,80.262]] as const;
 let n=1; for(const s of samples){const cat=await prisma.category.findUnique({where:{id:s[2]}})!; await prisma.complaint.create({data:{complaintCode:`RIT-2026-${String(n++).padStart(6,'0')}`,userId:user.id,title:s[0],description:s[1],categoryId:s[2],priority:s[3],status:n%2?Status.ASSIGNED:Status.IN_PROGRESS,latitude:s[4],longitude:s[5],address:'Chennai, Tamil Nadu',assignedDepartmentId:cat!.departmentId,slaDeadline:new Date(Date.now()+cat!.slaDays*86400000)}})}
 console.log('Seed complete: admin@resolveit.local / Password@123');
}
main().finally(()=>prisma.$disconnect());
