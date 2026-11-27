function Footer(){

    const year: number=new Date().getFullYear();

    return(
        <footer>
            <p>© {year} Booker. All rights reserved.</p>
        </footer>
    )
}

export default Footer