
async function loadUsers() {
    const usersList = document.getElementById("usersList");
    const loggedInUser = JSON.parse(
        localStorage.getItem("loggedInUser") || "null"
    );

    if (!loggedInUser) {
        usersList.innerHTML = "<p>Please log in to discover people.</p>";
        return;
    }

    try {
        const response = await fetch("/api/users");

        if (!response.ok) {
            throw new Error("Unable to load users");
        }

        const users = await response.json();
        usersList.innerHTML = "";

        const currentUser = users.find(
            user => user.username === loggedInUser.username
        );

        if (!currentUser) {
            usersList.innerHTML = "<p>Your account was not found.</p>";
            return;
        }

        const otherUsers = users.filter(
            user => user._id !== currentUser._id
        );

        if (otherUsers.length === 0) {
            usersList.innerHTML =
                "<p>No other members yet. Invite someone to join!</p>";
            return;
        }

        otherUsers.forEach(user => {
            const card = document.createElement("div");
            card.className = "post-card";

            const name = document.createElement("h3");
            name.textContent = "👤 " + user.username;

            const stats = document.createElement("p");
            stats.textContent =
                `Followers: ${user.followerCount} | Following: ${user.followingCount}`;

            const button = document.createElement("button");
            button.textContent = "Follow";

            button.onclick = async () => {
                button.disabled = true;

                try {
                    const result = await fetch(
                        `/api/users/${user._id}/follow`,
                        {
                            method: "PUT",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                followerId: currentUser._id
                            })
                        }
                    );

                    const data = await result.json();

                    if (!result.ok) {
                        alert(data.message);
                        return;
                    }

                    button.textContent = "Following";
                    stats.textContent =
                        `Followers: ${user.followerCount + 1} | Following: ${user.followingCount}`;
                } catch (error) {
                    alert("Unable to follow this user.");
                } finally {
                    button.disabled = false;
                }
            };

            card.appendChild(name);
            card.appendChild(stats);
            card.appendChild(button);

            usersList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        usersList.innerHTML = "<p>Unable to load users.</p>";
    }
}

loadUsers();
