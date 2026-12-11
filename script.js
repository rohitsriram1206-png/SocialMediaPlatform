
// ========================================
// SOCIALCONNECT - INTERACTIVE NEWS FEED
// ========================================

async function loadPosts() {
    const postsContainer = document.getElementById("posts");

    try {
        const response = await fetch("/api/posts");

        if (!response.ok) {
            throw new Error("Unable to load posts");
        }

        const posts = await response.json();
        postsContainer.innerHTML = "";

        if (posts.length === 0) {
            postsContainer.innerHTML =
                '<p class="empty-feed">✨ No posts yet. Be the first to share!</p>';
            return;
        }

        posts.forEach(post => {

            // Main post card
            const postElement = document.createElement("div");
            postElement.className = "post-card";

            // Post header
            const postHeader = document.createElement("div");
            postHeader.className = "post-header";

            const avatar = document.createElement("div");
            avatar.className = "post-avatar";
            avatar.textContent = "👤";

            const userInfo = document.createElement("div");
            userInfo.className = "post-user-info";

            const username = document.createElement("h3");
            username.textContent = "SocialConnect Member";

            const date = document.createElement("span");
            date.className = "post-date";

            const postDate = post.createdAt
                ? new Date(post.createdAt)
                : new Date();

            date.textContent = "🕒 " + postDate.toLocaleString();

            userInfo.appendChild(username);
            userInfo.appendChild(date);

            const menu = document.createElement("span");
            menu.className = "post-menu";
            menu.textContent = "✦";

            postHeader.appendChild(avatar);
            postHeader.appendChild(userInfo);
            postHeader.appendChild(menu);

            // Post content
            const content = document.createElement("p");
            content.className = "post-content";
            content.textContent = post.content;

            // Post actions
            const actions = document.createElement("div");
            actions.className = "post-action-bar";

            // Like button
            const likeButton = document.createElement("button");
            likeButton.className = "like-button";
            likeButton.textContent = `❤️ Like (${post.likes})`;

            likeButton.onclick = async () => {
                likeButton.disabled = true;

                try {
                    const result = await fetch(
                        `/api/posts/${post._id}/like`,
                        { method: "PUT" }
                    );

                    if (result.ok) {
                        await loadPosts();
                    } else {
                        alert("Unable to like this post.");
                    }
                } catch (error) {
                    alert("Error liking post.");
                } finally {
                    likeButton.disabled = false;
                }
            };

            // Comment count
            const commentCount = document.createElement("span");
            commentCount.className = "comment-count";
            commentCount.textContent =
                `💬 ${post.comments.length} Comments`;

            actions.appendChild(likeButton);
            actions.appendChild(commentCount);

            // Comments section
            const commentsSection = document.createElement("div");
            commentsSection.className = "comments-section";

            const commentsHeading = document.createElement("h4");
            commentsHeading.textContent = "💬 Comments";

            const commentsContainer = document.createElement("div");
            commentsContainer.className = "comments-list";

            post.comments.forEach(comment => {
                const commentItem = document.createElement("div");
                commentItem.className = "comment-item";

                const commentAvatar = document.createElement("span");
                commentAvatar.className = "comment-avatar";
                commentAvatar.textContent = "😊";

                const commentText = document.createElement("p");
                commentText.textContent = comment.text;

                commentItem.appendChild(commentAvatar);
                commentItem.appendChild(commentText);

                commentsContainer.appendChild(commentItem);
            });

            // Comment input
            const commentForm = document.createElement("div");
            commentForm.className = "comment-form";

            const commentInput = document.createElement("input");
            commentInput.placeholder = "Write something nice...";
            commentInput.className = "comment-input";

            const commentButton = document.createElement("button");
            commentButton.className = "comment-button";
            commentButton.textContent = "Send ➤";

            commentButton.onclick = async () => {
                const text = commentInput.value.trim();

                if (!text) {
                    alert("Please enter a comment!");
                    return;
                }

                commentButton.disabled = true;

                try {
                    const result = await fetch(
                        `/api/posts/${post._id}/comment`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({ text })
                        }
                    );

                    if (result.ok) {
                        await loadPosts();
                    } else {
                        alert("Unable to add comment.");
                    }
                } catch (error) {
                    alert("Error adding comment.");
                } finally {
                    commentButton.disabled = false;
                }
            };

            commentForm.appendChild(commentInput);
            commentForm.appendChild(commentButton);

            commentsSection.appendChild(commentsHeading);
            commentsSection.appendChild(commentsContainer);
            commentsSection.appendChild(commentForm);

            // Share button
            const shareButton = document.createElement("button");
            shareButton.className = "share-button";
            shareButton.textContent = "↗ Share";

            shareButton.onclick = async () => {
                try {
                    await navigator.clipboard.writeText(post.content);
                    shareButton.textContent = "✓ Copied!";
                } catch (error) {
                    alert("Could not copy post.");
                }
            };

            // Assemble card
            postElement.appendChild(postHeader);
            postElement.appendChild(content);
            postElement.appendChild(actions);
            postElement.appendChild(shareButton);
            postElement.appendChild(commentsSection);

            postsContainer.appendChild(postElement);
        });

    } catch (error) {
        console.error("Error loading posts:", error);
        postsContainer.innerHTML =
            '<p class="empty-feed">Unable to load posts. Please try again.</p>';
    }
}


// ========================================
// CREATE POST
// ========================================

async function createPost() {
    const postInput = document.getElementById("postContent");
    const content = postInput.value.trim();

    if (!content) {
        alert("Please write something!");
        return;
    }

    try {
        const response = await fetch("/api/posts", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ content })
        });

        if (!response.ok) {
            throw new Error("Unable to save post");
        }

        postInput.value = "";
        await loadPosts();

    } catch (error) {
        alert("Error saving post!");
        console.error(error);
    }
}


// LOAD POSTS WHEN PAGE OPENS
loadPosts();
// DISPLAY LOGGED-IN USER IN RIGHT SIDEBAR
const loggedInUser = JSON.parse(
    localStorage.getItem("loggedInUser") || "null"
);

const profileUsername = document.getElementById("profileUsername");
const profileEmail = document.getElementById("profileEmail");

if (loggedInUser && profileUsername && profileEmail) {
    profileUsername.textContent = loggedInUser.username;
    profileEmail.textContent = loggedInUser.email;
} else if (profileUsername && profileEmail) {
    profileUsername.textContent = "Guest";
    profileEmail.textContent = "Please log in to your account";
}