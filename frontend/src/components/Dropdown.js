// frontend/src/components/Dropdown.js
import React, { useState, useRef, useEffect } from "react";

export default function Dropdown({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  disabled = false,
  fullWidth = true,
  searchable = false,
  className = "",
  ...props
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter options based on search
  const filteredOptions = searchable
    ? options.filter(opt =>
        opt.label.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

  const selectedOption = options.find(opt => opt.value === value);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm("");
  };

  return (
    <div
      className={`dropdown-wrapper ${fullWidth ? "full-width" : ""} ${className}`}
      ref={dropdownRef}
    >
      {label && <label className="dropdown-label">{label}</label>}

      <div className={`dropdown-trigger ${isOpen ? "open" : ""}`}>
        <button
          type="button"
          className="dropdown-button"
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
          aria-expanded={isOpen}
        >
          <span className="dropdown-value">
            {selectedOption?.label || placeholder}
          </span>
          <span className="dropdown-arrow">▼</span>
        </button>
      </div>

      {isOpen && (
        <div className="dropdown-menu">
          {searchable && (
            <div className="dropdown-search">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                autoFocus
                className="dropdown-search-input"
              />
            </div>
          )}

          <div className="dropdown-items">
            {filteredOptions.length === 0 ? (
              <div className="dropdown-empty">No options found</div>
            ) : (
              filteredOptions.map(option => (
                <button
                  key={option.value}
                  type="button"
                  className={`dropdown-item ${
                    value === option.value ? "active" : ""
                  }`}
                  onClick={() => handleSelect(option.value)}
                >
                  <span className="dropdown-item-label">{option.label}</span>
                  {value === option.value && <span className="dropdown-checkmark">✓</span>}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}