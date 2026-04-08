import axios from "axios";
const api=axios.create({
     baseURL: "https://interview-and-resume-builder.onrender.com",
    withCredentials: true
})
export async function register({username,email,password}){
   try {
        const response = await api.post("/api/auth/register",{
            username,email,password
        })

        return response.data;
   } catch (err) {
        throw new Error(err.response?.data?.message || "Registration failed");
   }
    
}

export async function login({email,password}){
    try{
        const response=await api.post("/api/auth/login",{
            email,password
        })

        return response.data;

    } catch(err){
        if(err.response?.status==401){
            throw new Error("Invalid email or password")
        }
        throw new Error(err.response?.data?.message || "Login failed");
    }
}

export async function logout(){
    try{
        const response=await api.get("/api/auth/logout")

        return response.data;

    } catch(err){
        throw new Error("Logout failed");
    }
}

export async function getMe(){
    try{
        const response=await api.get("/api/auth/get-me")

        return response.data;

    } catch(err){
        throw new Error("Failed to fetch user data");
    }
}