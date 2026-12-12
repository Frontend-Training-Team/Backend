import mongoose from "mongoose";
import dotenv from 'dotenv'
dotenv.config()

// export async function mongooseConnect() {
//     try {
//         await mongoose.connect(process.env.MONGODB_URI)
//         console.log("DataBace Connected Successfully")
//     } catch (error) {
//         console.log(error)
//     }
// }

export async function mongooseConnect() {
    try {
        console.log({
            type: typeof process.env.MONGODB_URI,
            start: process.env.MONGODB_URI?.slice(0, 20),
            length: process.env.MONGODB_URI?.length
        });

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Database Connected Successfully");
    } catch (error) {
        console.log(error);
    }
}