import { Link } from "react-router-dom";

const NotFound = () => {
    return (
        <div className="w-screen h-screen flex items-center justify-center">
            <div className="flex flex-col items-center gap-2">
                <span className="text-8xl font-bold text-red-500">404</span>
                <span className="text-xl font-bold ">Not Found</span>
                <Link className="underline" to='/'>Back to Home</Link>
            </div>
        </div>
    )
}

export default NotFound;