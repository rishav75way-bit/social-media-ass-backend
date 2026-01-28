import app from './app';
import connectDB from './config/db';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5000;



if (process.env.MONGODB_URI) {
    connectDB();
} else {
    console.warn('WARNING: MONGODB_URI is not defined');
}

app.listen(PORT, () => {
    console.log(`Server running in ${PORT}`);
});
