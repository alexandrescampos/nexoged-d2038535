# Authentication rules

- Administrative password resets must update the profile's reset requirement and password-change timestamp together and verify persistence before returning success; login checks both the requirement and password age.