import { createContext } from 'react';

const UserContext = createContext({
    loggedIn: false,
    loggedUserId: null as string | null,
    profile_image: null as string | null
});

export default UserContext;