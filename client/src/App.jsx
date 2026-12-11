import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Header, Footer, CartDrawer, AuthModal } from "./components";
import { Home, Shop, Product, Checkout, Account, Stores, Contact, Policy, Reset } from "./pages";
import Admin from "./admin";
import { useApp } from "./store";

export default function App() {
  const { toast } = useApp();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) { setTimeout(() => { document.getElementById(hash.slice(1))?.scrollIntoView(); }, 60); }
    else { window.scrollTo(0, 0); }
  }, [pathname, hash]);
  return (<>
    <Header />
    <main>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:slug" element={<Product />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/account" element={<Account />} />
        <Route path="/stores" element={<Stores />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/policy/:name" element={<Policy />} />
        <Route path="/reset" element={<Reset />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<div className="wrap sec"><h1 className="g">Page not found</h1></div>} />
      </Routes>
    </main>
    <Footer /><CartDrawer /><AuthModal />
    <div className={"ts" + (toast ? " on" : "")} role="status">{toast}</div>
  </>);
}
