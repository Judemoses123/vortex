import { createAsyncThunk } from "@reduxjs/toolkit";
import { login } from "../Reducers/AuthReducer";
import api from "../../utils/api";

type signupData = {
    name: string,
    emailId: string,
    password: string
}


const signupAsync = createAsyncThunk<boolean, signupData>(
    "auth/signupAsync",
    async function (payload, { dispatch }) {
        try {
            let response = await api.post("/auth/signup", payload)

            if (response.status == 200 || response.status == 201) {
                dispatch(login(response.data));
                return true;
            } else {
                return false;
            }
        }
        catch (error) {
            console.log("Signup Async Failed");
            return false;
        }
    }
)

export default signupAsync;