# Demonstration only: boundary values for an integer range.
def boundary_values(low, high):
    """Return the classic boundary test inputs for the range [low, high]."""
    return [low - 1, low, low + 1, high - 1, high, high + 1]

if __name__ == "__main__":
    print(boundary_values(18, 60))  # e.g. valid ages 18 to 60
