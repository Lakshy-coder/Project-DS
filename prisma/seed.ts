import {PrismaClient} from '@prisma/client';
const prisma=new PrismaClient();
try{const email=process.env.OPS_USER??'ops@dellivery.local';await prisma.user.upsert({where:{email},create:{email,role:'operator'},update:{role:'operator'}});console.log('Operator identity seeded. Authentication secret remains environment-only.');}finally{await prisma.$disconnect();}
