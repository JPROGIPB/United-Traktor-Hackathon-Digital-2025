import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, sendPasswordResetEmail, sendEmailVerification, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { auth } from "../config/firebase";

// Login dengan email dan password
export const loginWithEmail = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return {
      success: true,
      user: userCredential.user,
      message: "Login berhasil",
    };
  } catch (error) {
    let errorMessage = "Terjadi kesalahan saat login";

    switch (error.code) {
      case "auth/user-not-found":
        errorMessage = "Email tidak ditemukan";
        break;
      case "auth/wrong-password":
        errorMessage = "Password salah";
        break;
      case "auth/invalid-email":
        errorMessage = "Email tidak valid";
        break;
      case "auth/user-disabled":
        errorMessage = "Akun telah dinonaktifkan";
        break;
      case "auth/too-many-requests":
        errorMessage = "Terlalu banyak percobaan login. Coba lagi nanti";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Register dengan email dan password
export const registerWithEmail = async (email, password, displayName) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    // Update profile dengan display name
    await updateProfile(userCredential.user, {
      displayName: displayName,
    });

    // Kirim email verifikasi
    await sendEmailVerification(userCredential.user);

    return {
      success: true,
      user: userCredential.user,
      message: "Registrasi berhasil. Silakan cek email untuk verifikasi",
    };
  } catch (error) {
    let errorMessage = "Terjadi kesalahan saat registrasi";

    switch (error.code) {
      case "auth/email-already-in-use":
        errorMessage = "Email sudah digunakan";
        break;
      case "auth/invalid-email":
        errorMessage = "Email tidak valid";
        break;
      case "auth/weak-password":
        errorMessage = "Password terlalu lemah. Minimal 6 karakter";
        break;
      case "auth/operation-not-allowed":
        errorMessage = "Operasi tidak diizinkan";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Logout
export const logout = async () => {
  try {
    await signOut(auth);
    return {
      success: true,
      message: "Logout berhasil",
    };
  } catch (error) {
    return {
      success: false,
      error: "Terjadi kesalahan saat logout",
    };
  }
};

// Reset password
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
    return {
      success: true,
      message: "Email reset password telah dikirim",
    };
  } catch (error) {
    let errorMessage = "Terjadi kesalahan saat mengirim email reset";

    switch (error.code) {
      case "auth/user-not-found":
        errorMessage = "Email tidak ditemukan";
        break;
      case "auth/invalid-email":
        errorMessage = "Email tidak valid";
        break;
      default:
        errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

// Change password (requires reauthentication). We attempt to sign in again
// with the current user's email and provided oldPassword, and if successful
// call updatePassword.

export const changePassword = async (oldPassword, newPassword) => {
  try {
    const user = auth.currentUser;
    if (!user || !user.email) return { success: false, error: 'No authenticated user' };

    // create credential and reauthenticate
    const cred = EmailAuthProvider.credential(user.email, oldPassword);
    await reauthenticateWithCredential(user, cred);

    // update password
    await updatePassword(user, newPassword);
    return { success: true, message: 'Password updated' };
  } catch (error) {
    console.error('changePassword error', error);
    let errorMessage = error.message || 'Failed to change password';
    // Map some common firebase error codes
    if (error.code === 'auth/wrong-password') errorMessage = 'Old password is incorrect';
    if (error.code === 'auth/weak-password') errorMessage = 'New password is too weak';
    return { success: false, error: errorMessage };
  }
};

// Listen to auth state changes
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Get current user
export const getCurrentUser = () => {
  return auth.currentUser;
};

// Check if user is authenticated
export const isAuthenticated = () => {
  return !!auth.currentUser;
};

// Check if email is verified
export const isEmailVerified = () => {
  return auth.currentUser?.emailVerified || false;
};

// Resend email verification
export const resendEmailVerification = async () => {
  try {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
      return {
        success: true,
        message: "Email verifikasi telah dikirim ulang",
      };
    } else {
      return {
        success: false,
        error: "Tidak ada user yang login",
      };
    }
  } catch (error) {
    return {
      success: false,
      error: "Terjadi kesalahan saat mengirim email verifikasi",
    };
  }
};



