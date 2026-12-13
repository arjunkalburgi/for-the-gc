import fs from "node:fs";
import path from "node:path";
import "./page.css";
import type { PostMeta } from "@/components/notion/types";
import PostCard from "@/components/PostCard";
import { whatsappUrl } from "@/app/siteMetadata";

export default function Home() {
    const file = path.join(process.cwd(), "data", "index.json");
    const posts: PostMeta[] = JSON.parse(fs.readFileSync(file, "utf8"));
    const listedPosts = posts.filter((post) => !post.unlisted);
    
    const hero = listedPosts.length > 0 ? listedPosts[0] : null;
    const rest = hero ? listedPosts.slice(1) : listedPosts;
    
    return (
        <main>
            <div className="intro">
                <h2>For the Group Chat</h2>
                <p>
                    This is where I share my small experiments in living better - getting out of bed, finishing books, or using my
                    phone less. I try to keep each one short so give it a read, try it for yourself, and let the gc know.{" "}
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                        Get the next one on WhatsApp →
                    </a>
                </p>
            </div>

            <section className="content">
                <div className="posts">
                {hero && (
                    <PostCard post={hero} featured />
                )}

                {rest.map((post) => (
                    <PostCard key={post.slug} post={post} />
                ))}
                </div>
            </section>
        </main>
    );
}
