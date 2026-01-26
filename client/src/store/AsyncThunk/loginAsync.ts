import { createAsyncThunk } from "@reduxjs/toolkit";
import { login } from "../Reducers/AuthReducer";
import api from "../../utils/api";

type loginData = {
    emailId: string,
    password: string
}

const loginAsync = createAsyncThunk<boolean, loginData>(
    "auth/loginAsync",
    async (payload, { dispatch }) => {
        try {
            let response = await api.post("/auth/login", payload)


            if (response.status == 200 || response.status == 201) {
                dispatch(login(response.data));
                return true;
            }
            else {
                return false;
            }
        }
        catch (error) {
            console.log("Login Async Failed");
            return false;
        }
    }
)

export default loginAsync;