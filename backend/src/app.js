
const express=require('express');
const cookieParser=require('cookie-parser');
const cors=require('cors');
const app=express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: [
        "http://localhost:5173", 
        "http://localhost:5174",
        "https://interview-and-resume-builder.vercel.app",
        "https://interview-and-resu-git-5a61e6-shivamsiingh01-gmailcoms-projects.vercel.app",
        "https://interview-and-resume-builder-6gwp2yk8b.vercel.app"
    ],
    credentials: true
}));
//reeuire all the routes here
const authRouter=require('./routes/auth.routes');
const interviewRouter=require('./routes/interview.routes');

//using all the routes here
app.use("/api/auth",authRouter)
app.use("/api/interview",interviewRouter)

module.exports=app;