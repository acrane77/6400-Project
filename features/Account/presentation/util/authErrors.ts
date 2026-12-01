import { FirebaseError } from "firebase/app"

export function getAuthErrorMessage(error: unknown): string {
    if(error instanceof Error && (error.message === "Username is already in use." || error.message === "Invalid username.")) {
        return error.message
    }

    if (!(error instanceof FirebaseError)) {
        return "Something went wrong. Please try again."
    }

    switch (error.code) {
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
            return "Incorrect email or password."

        case "auth/invalid-email":
            return "Please enter a valid email address."

        case "auth/weak-password":
            return "Password must be at least 6 characters long."

        case "auth/email-already-in-use":
            return "An account with this email already exists."

        case "auth/too-many-requests":
            return "Too many attempts. Please try again later."

        case "auth/network-request-failed":
            return "Unable to connect. Check your internet connection."

        default:
            return "Authentication failed. Please try again."
    }
}
