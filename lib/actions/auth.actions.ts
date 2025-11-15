'use server';

import { initAuth } from "@/lib/better-auth/auth";
import { inngest } from "@/lib/inngest/client";
import { headers } from "next/headers";

export const signUpWithEmail = async ({ email, password, fullName, country, investmentGoals, riskTolerance, preferredIndustry }: SignUpFormData) => {
    try {
        const auth = await initAuth();
        const response = await auth.api.signUpEmail({ body: { email, password, name: fullName } })

        if (response) {
            await inngest.send({
                name: 'app/user.created',
                data: { email, name: fullName, country, investmentGoals, riskTolerance, preferredIndustry }
            })
        }

        return { success: true, data: response }
    } catch (e: any) {
        console.log('Sign up failed', e)
        
        // Extract detailed error message from better-auth
        let errorMessage = 'Sign up failed. Please try again.';
        
        // Try multiple ways to extract error message
        if (e?.message) {
            errorMessage = e.message;
        } else if (e?.error?.message) {
            errorMessage = e.error.message;
        } else if (e?.error) {
            errorMessage = typeof e.error === 'string' ? e.error : JSON.stringify(e.error);
        } else if (e?.data?.message) {
            errorMessage = e.data.message;
        } else if (typeof e === 'string') {
            errorMessage = e;
        }
        
        // Map common error messages to user-friendly ones
        const lowerMessage = errorMessage.toLowerCase();
        if ((lowerMessage.includes('email') && lowerMessage.includes('already')) || lowerMessage.includes('exists') || lowerMessage.includes('duplicate')) {
            errorMessage = 'This email is already registered. Please sign in instead.';
        } else if (lowerMessage.includes('password') && (lowerMessage.includes('weak') || lowerMessage.includes('too short'))) {
            errorMessage = 'Password is too weak. Please use a stronger password (at least 8 characters).';
        } else if (lowerMessage.includes('password') && lowerMessage.includes('length')) {
            errorMessage = 'Password must be at least 8 characters long.';
        } else if (lowerMessage.includes('invalid') && lowerMessage.includes('email')) {
            errorMessage = 'Please enter a valid email address.';
        } else if (lowerMessage.includes('validation') || lowerMessage.includes('required')) {
            errorMessage = 'Please fill in all required fields correctly.';
        }
        
        return { success: false, error: errorMessage }
    }
}

export const signInWithEmail = async ({ email, password }: SignInFormData) => {
    try {
        const auth = await initAuth();
        const response = await auth.api.signInEmail({ body: { email, password } })

        return { success: true, data: response }
    } catch (e: any) {
        console.log('Sign in failed', e)
        
        // Extract detailed error message from better-auth
        let errorMessage = 'Sign in failed. Please try again.';
        
        // Try multiple ways to extract error message
        if (e?.message) {
            errorMessage = e.message;
        } else if (e?.error?.message) {
            errorMessage = e.error.message;
        } else if (e?.error) {
            errorMessage = typeof e.error === 'string' ? e.error : JSON.stringify(e.error);
        } else if (e?.data?.message) {
            errorMessage = e.data.message;
        } else if (typeof e === 'string') {
            errorMessage = e;
        }
        
        // Map common error messages to user-friendly ones
        const lowerMessage = errorMessage.toLowerCase();
        if (lowerMessage.includes('invalid') && lowerMessage.includes('password')) {
            errorMessage = 'Incorrect password. Please try again.';
        } else if (lowerMessage.includes('invalid') && lowerMessage.includes('credentials')) {
            errorMessage = 'Invalid email or password. Please check your credentials and try again.';
        } else if (lowerMessage.includes('user') && (lowerMessage.includes('not found') || lowerMessage.includes('not exist') || lowerMessage.includes('does not exist'))) {
            errorMessage = 'No account found with this email. Please sign up first.';
        } else if (lowerMessage.includes('email') && (lowerMessage.includes('not found') || lowerMessage.includes('not exist'))) {
            errorMessage = 'No account found with this email. Please sign up first.';
        } else if (lowerMessage.includes('password') && (lowerMessage.includes('incorrect') || lowerMessage.includes('wrong'))) {
            errorMessage = 'Incorrect password. Please try again.';
        } else if (lowerMessage.includes('unauthorized') || lowerMessage.includes('authentication failed')) {
            errorMessage = 'Invalid email or password. Please check your credentials and try again.';
        }
        
        return { success: false, error: errorMessage }
    }
}

export const signOut = async () => {
    try {
        const auth = await initAuth();
        await auth.api.signOut({ headers: await headers() });
        return { success: true }
    } catch (e) {
        console.log('Sign out failed', e)
        return { success: false, error: 'Sign out failed' }
    }
}
