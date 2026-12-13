import React from "react";
import { FC } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Watch from "./pages/Watch";
import Upload from "./pages/Upload";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import { Provider } from "react-redux";
import store from "./store/store";
import Accounts from "./pages/Accounts";
import MainLayout from "./layouts/MainLayout";
import MyProfile from "./pages/Me";
import Videos from "./pages/Videos";
import You from "./pages/You";
import { Toaster } from "sonner";
import NextTopLoader from "nextjs-toploader";

const App = () => {
  return (
    <Provider store={store}>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#111111",
            color: "#ff8566",
            border: "1px solid #ff8566",
          },
          duration: 1500,
        }}
      />
      <BrowserRouter>
        <NextTopLoader color="#ff8566" height={2} />
        <Routes>

          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/watch/:videoId" element={<Watch />} />
            <Route path="/videos" element={<Videos />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/profile/:userId" element={<Profile />} />
            <Route path="/me" element={<MyProfile />} />
            <Route path="/you" element={<You />} />
          </Route>

          <Route path="/accounts" element={<Accounts />} />
          <Route path="*" element={<NotFound />} />

        </Routes>
      </BrowserRouter>
    </Provider>
  );
};
export default App;